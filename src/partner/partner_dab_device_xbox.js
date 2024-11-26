/**
 Copyright 2024 Google LLC
 Licensed under the Apache License, Version 2.0 (the "License");
 you may not use this file except in compliance with the License.
 You may obtain a copy of the License at
 http://www.apache.org/licenses/LICENSE-2.0
 Unless required by applicable law or agreed to in writing, software
 distributed under the License is distributed on an "AS IS" BASIS,
 WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 See the License for the specific language governing permissions and
 limitations under the License.
 */

import {PartnerDabDevice} from "./partner_dab_device.js";
import {getLogger} from "../lib/util.js";
const logger = getLogger();

import { createRequire } from "module";
const require = createRequire(import.meta.url);

const fs = require('fs')
const exec = require('child_process').exec;
var TcpPortUsed = require('tcp-port-used');

var WebSocket = require('ws');

/*
 * This is a sample Partner DAB Device Bridge Implementation that shows
 * how to extend DabDeviceInterface and implement the abstract methods.
 *
 * The Bridge is responsible for constructing the PartnerDabDevice object and providing the dabDeviceId and deviceIp.
 */
export class PartnerDabDeviceXbox extends PartnerDabDevice {


    /**
     * Given a deviceIP, this function MUST return true or false depending on if this implementation
     * can handle DAB translation for this device IP. For example, you may check available native automation hooks,
     * firmware, or other native configuration requirements for this DAB Bridge implementation to work with the target.
     *
     * This function is static, and will be called during add-device, before the construction of the class as an instance.
     *
     * @param deviceIP The target IP address of the device the user wishes to start DAB bridging for.
     */
    static async isCompatible(deviceIP){
        logger.info(`> isCompatible(${deviceIP})`)
        // Do checks and return true if target deviceIP can be used for your DAB implementation.
        // You may also throw errors, the bridge will catch these and use them as reasoning for why the add-device failed.

        TcpPortUsed.check(2869, deviceIP)
        .then(function(inUse) {
            console.log('Port 2869 usage: ' + inUse);
        }, function(err) {
            console.error('No 2869 port connection:', err.message);
            logger.error(`Device (${deviceIP}) is not an XBox, or is offline, or is turned off.`);
            return false;
        });

        try {
            const response = await fetch(`https://${deviceIP}:11443/js/settings.json`);
            const json = await response.json();
            console.log(json);
        }
        catch (e) {
            console.error(e);
            return false;
        }

        //Any resources, connections, or properties created in the process of confirming that your bridge implementation
        // is fully compatible with the target deviceIP must be cleaned up.
        return true;
    }

    /**
     * This constructor is called by the Bridge after isTargetDABCompatible() return true, but before any other DAB
     * operation functions are invoked.
     *
     * You may use this opportunity to instantiate long-living connections, shared objects, or other properties needed
     * to successfully execute the below DAB functions.
     *
     * @param deviceIP IP Address of the DUT that this implementation must translate DAB requests for.
     *                 You can assume that this IP address is reachable.
     * @param dabDeviceId DAB Device ID that was generated for this specific object instance.
     *                    Used internally for topic subscription and routing.
     */
     constructor(dabDeviceId, deviceIP) {
        logger.info(`> constructor(${dabDeviceId}, ${deviceIP})`)
        super(dabDeviceId);
        this.deviceIP = deviceIP;
        // Use for storing any properties or object building.
        // Note that async / await calls cannot be made here, but can be in the init() method below,
        // which will be called immediately after construction.

        // DEBUG:
        fs.writeFile('dabDeviceId', dabDeviceId + "\n",  err => { if (err) console.error(err) });
    }


    /**
     * This async initialization function is called immediately after the construction of this class,
     * but before any DAB functions below are invoked.
     *
     * @param uri MQTT Broker URI that is used by the superclass init.
     * @returns super.init(uri); --> already predefined
     */
    init = async (uri) => {
        logger.debug("Initializing in partner implementation.");
        // Use in-built logger to send .info() .debug() or .error() messages.

        // Instantiate any websockets, connections, and other persistent properties needed to handle DAB requests.
        // get CSRF-Token
        try {
            await this.getToken();
        }
        catch (e) {
            return this.dabResponse(e.status, e.statusText);
        }

        // set user automatically sign in (in Dev Mode)
        try {
             this.setUserAutoSignIn();
        }
        catch (e) {
             return this.dabResponse(e.status, e.statusText);
        }

        // start application status monitor
        let ip = this.deviceIP;
        this.processesList = [];
        this.taskMon = new WebSocket(`wss://${ip}:11443/api/resourcemanager/processes`);
        this.taskMon.on('error', console.error);
        this.taskMon.on('message', (data) => {
            let json = JSON.parse(data.toString());
            this.processesList = json.Processes;
        });

        return super.init(uri);
    }

    /**
     * type ListSupportedOperationRequest = DabRequest
     * @returns interface ListSupportedOperationResponse extends DabResponse {
     *    operations: string [];
     * }
     * operations/list
     */
    listSupportedOperations = async () => {
        logger.info("> listSupportedOperations")
        return this.dabResponse(200, {operations: [
            "applications/list", "applications/launch", "applications/launch-with-content",
            "applications/get-state", "applications/exit", "device/info", "system/restart",
            "system/settings/list", "system/settings/get", "system/settings/set",
            "input/key/list", "input/key-press", "input/long-key-press", "output/image",
            "device-telemetry/start", "device-telemetry/stop", "app-telemetry/start",
            "app-telemetry/stop", "health-check/get", "voice/list", "voice/send-text",
            "version"]
        });
    }

    /**
     * type GetDeviceInformationRequest = DabRequest
     * @returns
     * interface GetDeviceInformationResponse extends DabResponse {
     *    manufacturer: string;
     *    model: string;
     *    serialNumber: string;
     *    chipset: string;
     *    firmwareVersion: string;
     *    firmwareBuild: string;
     *    networkInterfaces: NetworkInterface [];
     *    displayType: DisplayType;
     *    screenWidthPixels: number;
     *    screenHeightPixels: number;
     *    uptimeSince: unix_timestamp_ms;
     *    deviceId: string;
     * }
     * device/info
     */
    deviceInfo = async () => {
        logger.info("> deviceInfo")

        try {
            // const response = await fetch(`https://${this.deviceIP}:11443/api/os/info`);
            let response = await fetch(`https://${this.deviceIP}:11443/ext/xbox/info`);
            let json = await response.json();
            //console.log(json);
            const model = json["ConsoleType"];
            const serialNumber = json["SerialNumber"];

            const arr = json["OsVersion"].split(".");
            //console.log(arr);
            const firmwareVersion = arr[0] + '.' + arr[1];
            const firmwareBuild = arr[2];
            
            const deviceId = json["DeviceId"];

            response = await fetch(`https://${this.deviceIP}:11443/ext/settings`);
            json = (await response.json()).Settings;
            //console.log(json);
            function get(name, field) {
                return json.find((e) => e.Name == name)[field];
            }

            let displayType = undefined;
            if (model.includes('Xbox'))
                displayType = "External";
            
            const resolution = get("TVResolution", "Value");
            const screenResolution = this.getScreenSize(resolution);

            response = await fetch(`https://${this.deviceIP}:11443/api/networking/ipconfig`, {
                method: "GET"
            });
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            json = await response.json();
            //console.log(json);

            let type, ethernet = [];
            for (let i = 0; i < json.Adapters.length; i++) {
                let description = json.Adapters[i].Description.split(" ");
                if (description[3] === 'WiFi')
                    type = 'WiFi';
                else
                    type = json.Adapters[i].Type;
                let ipAddress = json.Adapters[i].IpAddresses[0].IpAddress;
                if (ipAddress != '0.0.0.0') {
                    ethernet.push({
                        "connected": true,
                        "macAddress": json.Adapters[i].HardwareAddress,
                        "ipAddress": ipAddress,
                        "dns": [json.Adapters[i].DNSAddresses[0], json.Adapters[i].DNSAddresses[1]],
                        "type": type
                    });
                } else {
                    ethernet.push({
                        "connected": false,
                        "macAddress": json.Adapters[i].HardwareAddress,
                        "ipAddress": undefined,
                        "dns": undefined,
                        "type": type
                    });
                }
            }
            console.log(ethernet);

            return this.dabResponse(200, {
                manufacturer: "Microsoft",
                model: model,
                serialNumber: serialNumber,
                chipset: "Unknown", // no way to get data
                firmwareVersion: firmwareVersion,
                firmwareBuild: firmwareBuild,
                networkInterfaces: ethernet,
                displayType: displayType,
                screenWidthPixels: screenResolution.width,
                screenHeightPixels: screenResolution.height,
                uptimeSince: 0, // no way to get data
                deviceId: deviceId
            });
        }
        catch (e) {
            console.error(e);
            return this.dabResponse(e.status, e.statusText);
        }
    }

    /**
     * type ListApplicationsRequest = DabRequest
     * interface Application {
     *    appId: string;
     *    friendlyName?: string;
     *    version?: string;
     * }
     * @returns interface ListApplicationsResponse extends DabResponse {
     *    applications: Application [];
     * }
     * Please refer to DAB Specification for exact details about field formats.
     * applications/list
     */
    listApps = async () => {
        logger.info("> listApps")
        try {
            const response = await fetch(`https://${this.deviceIP}:11443/api/app/packagemanager/packages`);
            const json = await response.json();
            const apps = json.InstalledPackages.map(function (x) {
                return {
                    friendlyName: x.PackageRelativeId,
                    appId: x.Name.includes("YouTube") ? "YouTube" : x.Name
                };
            });

            return this.dabResponse(200, {"applications": apps});
        }
        catch (e) {
            console.error(e);
            return this.dabResponse(e.status, e.statusText);
        }
    }

    /**
     *
     * @param data interface LaunchApplicationRequest extends DabRequest {
     *    appId: string;
     *    parameters?: string [];
     * }
     * @returns type LaunchApplicationResponse = DabResponse
     * applications/launch
     */
    launchApp = async (data) => {
        logger.info(`> launchApp(${data.appId})`)
        console.log(data)

        let appId = "";
        try {
            await this.tokenVerification();
            await this.deleteStarboardArguments(data.appId);
            // get YouTube package name id
            appId = await this.describePackage(data.appId, "PackageRelativeId");
        }
        catch (e) {
            console.error(e);
            if (e.message === 'fetch failed') {
                logger.error(`Network connection failure on the Device. Fetch request failed...`);
                return this.dabResponse(500, "Network connection failure on the Device. Fetch request failed...");
            } else {
                logger.error(e.message);
                return this.dabResponse(e.status, e.statusText);
            }
        }

        // run
        try {
            // Start
            const response = await fetch(`https://${this.deviceIP}:11443/api/taskmanager/app?appid=${btoa(appId)}`, {
                method: "POST",
                headers: {
                    "Content-Length": 0,
                    "X-CSRF-Token": this.CSRF_Token
                }
            });
            //console.log(response)
            if (! response.ok)
                throw response
            //console.log("response: ", response)
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            //const text = await response.text();

            // early exit if not a "YouTube" was requested
            if (data.appId != "YouTube" && data.appId != "YouTubeTV")
                return this.dabResponse(200);

            // YouTube and YTS specific part:
            function getJsonFromQuery(query) {
                var result = {};
                query.split("&").forEach(function(part) {
                    var item = part.split("=");
                    result[item[0]] = decodeURIComponent(item[1]);
                });
                return result;
            }

            let yts_server = "", yts_agent_id = "", redirect;
            if (data.parameters) {
                if (data.parameters.length > 0) {
                    console.log("data.parameters:", data.parameters)
                    console.log("parsed params:", getJsonFromQuery(data.parameters[0]))
                    let params = {}
                    decodeURIComponent(data.parameters[0])
                        .split("&")
                        .forEach(item => {
                            let keyvalue = item.split("=");
                            params[keyvalue[0]] = keyvalue[1];
                        });
                    
                    console.log("params:", params)

                    yts_server = params["yts_server"];
                    console.log("yts_server:", yts_server)
                    yts_agent_id = params["yts_agent_id"];
                    console.log("yts_agent_id:", yts_agent_id)

                    redirect = params["redirect"];
                    console.log("redirect:", redirect)
                }
            }
            console.log("base64 appId: ", btoa(appId))

            // wait up to 6 seconds to launch YouTube
            TcpPortUsed.waitUntilUsedOnHost(9222, this.deviceIP, 500, 6000)
            .then(() => {
                logger.info("Cobalt accepting connections")
            }, (err) => {
                logger.error(err);
                throw { status: 503, statusText: "Cobalt still not started" }
            });

            await new Promise(r => setTimeout(r, 100));
            this.setupCobaltConnection(this.deviceIP, 9222);
            this.ws.on('error', async(err) => {
                logger.error(`Cobalt DevTools connection failed: ${err.message}`);
                if (err.code === 'ETIMEDOUT') {
                    logger.error(`Looks like Cobalt is unavailable. Can't connect to ${this.deviceIP}:9222`);
                }
            });
            let ready = false; // flag
            this.ws.on('open', async () => {
                console.log("opened!");
                await this.setupChromeDevTools();

                if (data.parameters) {
                    if (data.parameters.length > 0) {
                        // YTS endpoint:
                        redirect = redirect || `https://yts.devicecertification.youtube/agent/agent.html?yts_server=${yts_server}&yts_agent_id=${yts_agent_id}`;

                        this.send({"id":26,"method":"Runtime.compileScript","params":{"expression":"","sourceURL":"","persistScript":false,"executionContextId":1}})
                        this.devTools.Redirect(redirect);
                        await new Promise(r => setTimeout(r, 1000));
                        ready = true;
                    }
                }
            });

            this.ws.on('message', function message(data) {
                //console.log('received: %s', data);
            });

            this.ws.onclose = function () {
                console.log("Connection closed...");
            };

            if (data.parameters) {
                if (data.parameters.length > 0) {
                    for (let i = 0; i < 10; i++) { // 10 seconds
                        if (ready)
                            break;
                        await new Promise(r => setTimeout(r, 1000));
                    }
                }
            }
            else
                ready = true;

            if (ready)
                return this.dabResponse(200);
            else
                return this.dabResponse(500, "Internal Server Error");
        }
        catch (e) {
            console.log(e);
            if (e.status === 400 && e.statusText === 'Bad Request') {
                if (appId.length === 0) {
                    logger.error("No applications available on the device!");
                    return this.dabResponse(400, "No applications available on the device!");
                } else if (appId.length > 0) {
                    logger.error("Can't start, because sign in is required");
                    return this.dabResponse(400, "Can't start, because sign in is required");
                }
            } else if (e.status === 403 && e.statusText === 'CSRF Token Invalid') {
                logger.error("CSRF Token Invalid! The Token is currently being updated ...");
                try {
                    if (await this.getToken()) {
                        logger.info(`The Token is now updated!`);
                        return await this.launchApp(data);
                    }
                }
                catch (e) {
                    //console.error(e);
                    return this.dabResponse(e.status, e.statusText);
                }
            } else {
                logger.error(e.statusText);
                return this.dabResponse(e.status, e.statusText);
            }
        }
    }

    /**
     *
     * @param data interface LaunchApplicationWithContentRequest extends DabRequest {
     *    appId: string;
     *    contentId: string;
     *    parameters?: string [];
     * }
     * @returns type LaunchApplicationWithContentResponse = DabResponse
     * applications/launch-with-content
     */
    launchWithContent = async (data) => {
        logger.info("> launchWithContent")
        console.log(data)

        if (data.appId === "YouTube" || data.appId === "YouTubeTV") {
            let contentUrl = "https://www.youtube.com/tv?v=";
            if (data.contentId) {
                contentUrl += data.contentId;
                console.log("contentUrl:", contentUrl);
            } else {
                return this.dabResponse(404, "data.contentId is UNDEFINED");
            }
            if (data.parameters) {
                if (data.parameters.length > 0) {
                    console.log("data.parameters:", data.parameters);
                    for (let i = 0; i < data.parameters.length; i++) {
                        contentUrl += "&";
                        contentUrl += data.parameters[i];
                    }
                    console.log("contentUrl:", contentUrl);
                }
            }
            
            let appId = "";
            try {
                await this.tokenVerification();
                // get YouTube package name id
                appId = await this.describePackage(data.appId, "PackageRelativeId");
                await this.createStarboardArguments(data.appId, contentUrl);
            }
            catch (e) {
                console.error(e);
                if (e.message === 'fetch failed') {
                    logger.error(`Network connection failure on the Device. Fetch request failed...`);
                    return this.dabResponse(500, "Network connection failure on the Device. Fetch request failed...");
                } else {
                    logger.error(e.message);
                    return this.dabResponse(e.status, e.statusText);
                }
            }

            // run
            try {
                // Start
                const response = await fetch(`https://${this.deviceIP}:11443/api/taskmanager/app?appid=${btoa(appId)}`, {
                    method: "POST",
                    headers: {
                        "Content-Length": 0,
                        "X-CSRF-Token": this.CSRF_Token
                    }
                });
                //console.log(response)
                if (! response.ok)
                    throw response
                //console.log("response: ", response)
                logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
                
                // wait up to 6 seconds to launch YouTube
                TcpPortUsed.waitUntilUsedOnHost(9222, this.deviceIP, 500, 6000)
                .then(() => {
                    logger.info("Cobalt accepting connections")
                }, (err) => {
                    logger.error(err);
                    throw { status: 503, statusText: "Cobalt still not started" }
                });

                await new Promise(r => setTimeout(r, 100));
                this.setupCobaltConnection(this.deviceIP, 9222);
                this.ws.on('error', async(err) => {
                    logger.error(`Cobalt DevTools connection failed: ${err.message}`);
                    if (err.code === 'ETIMEDOUT') {
                        logger.error(`Looks like Cobalt is unavailable. Can't connect to ${this.deviceIP}:9222`);
                    }
                });
                this.ws.on('open', async () => {
                    console.log("opened!");
                    await this.setupChromeDevTools();
                    // Wait until the user accounts window appears
                    await new Promise(r => setTimeout(r, 5000));
                    if (data.appId === "YouTube") {
                        // then the first account is automatically selected
                        this.keyPress({ keyCode: "KEY_ENTER" });
                    } else if (data.appId === "YouTubeTV") {
                        // the third 'Guest' account is automatically selected
                        this.keyPress({ keyCode: "KEY_LEFT" });
                        await new Promise(r => setTimeout(r, 700));
                        this.keyPress({ keyCode: "KEY_RIGHT" });
                        await new Promise(r => setTimeout(r, 700));
                        this.keyPress({ keyCode: "KEY_RIGHT" });
                        await new Promise(r => setTimeout(r, 700));
                        this.keyPress({ keyCode: "KEY_ENTER" });
                    }
                });

                this.ws.on('message', function message(data) {
                    //console.log('received: %s', data);
                });

                this.ws.onclose = function () {
                    console.log("Connection closed...");
                };

                return this.dabResponse(200);
            }
            catch (e) {
                console.log(e);
                if (e.status === 400 && e.statusText === 'Bad Request') {
                    if (appId.length === 0) {
                        logger.error("No applications available on the device!");
                        return this.dabResponse(400, "No applications available on the device!");
                    } else if (appId.length > 0) {
                        logger.error("Can't start, because sign in is required");
                        return this.dabResponse(400, "Can't start, because sign in is required");
                    }
                } else if (e.status === 403 && e.statusText === 'CSRF Token Invalid') {
                    logger.error("CSRF Token Invalid! The Token is currently being updated ...");
                    try {
                        if (await this.getToken()) {
                            logger.info(`The Token is now updated!`);
                            return await this.launchApp(data);
                        }
                    }
                    catch (e) {
                        //console.error(e);
                        return this.dabResponse(e.status, e.statusText);
                    }
                } else {
                    logger.error(e.statusText);
                    return this.dabResponse(e.status, e.statusText);
                }
            }
        } else {
            return this.dabResponse(404, "data.appId does not match with YouTube, or YouTubeTV");
        }
    }

    /**
     *
     * @param data interface GetApplicationStateRequest extends DabRequest {
     *    appId: string;
     * }
     * @returns interface GetApplicationStateResponse extends DabResponse {
     *    state: string;
     * }
     * applications/get-state
     */
    getAppState = async (data) => {
        logger.info(`> getAppState(${data.appId})`)

        let appId = data.appId;
        let process = this.processesList.find((p) => p.AppName == appId);
        if (process) {
            return this.dabResponse(200, {
                state: process.IsRunning ? "FOREGROUND" : "STOPPED"
            });
        }

        return this.dabResponse(200, {
            state: "STOPPED"
        });
    }

    /**
     *
     * @param data interface ExitApplicationRequest extends DabRequest {
     *    appId: string;
     *    background?: boolean;
     * }
     * @returns interface ExitApplicationResponse extends DabResponse {
     *    state: string;
     * }
     * applications/exit
     */
    exitApp = async (data) => {
        logger.info(`> exitApp(${data.appId})`)
        
        let appId = "";
        try {
            appId = await this.describePackage(data.appId, "PackageFullName");
            await this.deleteStarboardArguments(appId);
        }
        catch (e) {
            console.error(e);
            if (e.message === 'fetch failed') {
                logger.error(`Ethernet connection failure on the Device. Fetch request failed...`);
                return this.dabResponse(400, "Ethernet connection failure on the Device. Fetch request failed...");
            } else {
                logger.error(e.message);
                return this.dabResponse(e.status, e.statusText);
            }
        }
        
        // exit
        try {
            const response = await fetch(`https://${this.deviceIP}:11443/api/taskmanager/app?package=${btoa(appId)}`, {
                method: "DELETE",
                headers: {
                    "Content-Length": 0,
                    "X-CSRF-Token": this.CSRF_Token
                }
            });
            //console.log(response)
            if (! response.ok)
                throw response
            //console.log("response: ", response)
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            const state = await this.getApplicationState();
            if (state != undefined)
                return this.dabResponse(200, {state: state});
            else
                return this.dabResponse(200, {state: "UNDEFINED"});
        }
        catch (e) {
            console.log(e);
            return this.dabResponse(e.status, e.statusText);
        }
    }

    /**
     * type RestartDeviceRequest = DabRequest
     * @returns type RestartDeviceResponse = DabResponse
     * system/restart
     */
    restartDevice = async () => {
        logger.info("> restartDevice");

        try {
            await this.tokenVerification();
            const response = await fetch(`https://${this.deviceIP}:11443/api/control/restart`, {
                method: "POST",
                headers: {
                    "X-CSRF-Token": this.CSRF_Token
                }
            });
            if (! response.ok)
                throw response
            //console.log("response: ", response);
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            logger.info("Please wait, the device is restarting ...");
            this.CSRF_Token = undefined;
            return this.dabResponse(200);
        }
        catch (e) {
            console.error(e);
            return this.dabResponse(e.status, e.statusText);
        }
    }

    /**
     * type ListSupportedKeysRequest = DabRequest
     * @returns interface ListSupportedKeysResponse extends DabResponse {
     *    keyCodes: string [];
     * }
     * input/key/list
     */
    listSupportedKeys = async (data) => {
        logger.info("> listSupportedKeys")
        const keyNames = Object.keys(this.keyboardKeyCodes);
        return this.dabResponse(200, {keyCodes: keyNames});
    }

    /**
     * @param data interface SendKeyPressRequest extends DabRequest {
     *    keyCode: string;
     * }
     * @returns type SendKeyPressResponse = DabResponse
     * input/key-press
     */
    // super.keyPress(data)

    /**
     * @param data interface SendLongKeyPressRequest extends DabRequest {
     *    keyCode: string;
     *    durationMs: int;
     * }
     * @returns type SendLongKeyPressResponse = DabResponse
     * input/long-key-press
     */
    // super.keyPressLong(data)

    /**
     *
     * @param data interface SendVoiceAsTextRequest extends DabRequest {
     *    requestText: string;
     *    voiceSystem: string;
     * }
     * @returns type SendVoiceAsTextResponse = DabResponse
     * voice/send-text
     */
    // super.sendVoiceText(data)

    /**
     *
     * @param data interface SendVoiceAsAudioRequest extends DabRequest {
     *    fileLocation: url;
     *    voiceSystem?: string;
     * }
     * @returns type SendVoiceAsAudioResponse = DabResponse
     * voice/send-audio
     */
    sendVoiceAudio = async (data) => {
        logger.info("> sendVoiceAudio")
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * type ListSupportedVoiceSystemsRequest = DabRequest
     * interface VoiceSystem {
     *    name: string;
     *    enabled: boolean;
     * }
     * @returns interface ListSupportedVoiceSystemsResponse extends DabResponse {
     *    voiceSystems: VoiceSystem [];
     * }
     * voice/list
     */
    voiceList = async () => {
        logger.info("> voiceList")
        return this.dabResponse(200, {"voiceSystems": []});
    }

    /**
     *
     * @param data interface SetVoiceSystemRequest extends DabRequest {
     *    voiceSystem: VoiceSystem;
     * }
     * @returns interface SetVoiceSystemResponse extends DabResponse {
     *    voiceSystem: VoiceSystem;
     * }
     * voice/set
     */
    voiceSet = async (data) => {
        logger.info("> voiceSet")

        return this.dabResponse(501, "Not implemented.");
    }

    /**
     *
     * @param data interface StartDeviceTelemetryRequest extends DabRequest {
     *    duration: number;
     * }
     * @returns interface StartDeviceTelemetryResponse extends DabResponse {
     *    duration: number;
     * }
     * device-telemetry/start
     */
    startDeviceTelemetry = async (data) => {
        logger.info("> startDeviceTelemetry")
        return await this.startDeviceTelemetryImpl(data, async () => {
            // DabDeviceInterface handles firing and reporting device telemetry on its own using startDeviceTelemetryImpl
            // As a partner, you just need to implement this callback function and return data
            // This function will be invoked in regular intervals as per the request duration.
            return this.dabResponse(501, "Not implemented.");
        })
    };

    /**
     * Already implemented on partner behalf, no action needed.
     *
     * interface StopDeviceTelemetryRequest extends DabRequest
     * @returns type StopDeviceTelemetryResponse = DabResponse
     * device-telemetry/stop
     */
    stopDeviceTelemetry = async () => {
        logger.info("> stopDeviceTelemetry")
        return await this.stopDeviceTelemetryImpl();
    };

    /**
     *
     * @param data interface StartApplicationTelemetryRequest extends DabRequest {
     *    appId: string;
     *    duration: number;
     * }
     * @returns interface StartApplicationTelemetryResponse extends DabResponse {
     *    duration: number;
     * }
     * app-telemetry/start
     */
    startAppTelemetry = async (data) => {
        logger.info("> startAppTelemetry")
        return await this.startAppTelemetryImpl(data, async (appId) => {
            // DabDeviceInterface handles firing and reporting app telemetry on its own using startAppTelemetryImpl
            // As a partner, you just need to implement this callback function and return data
            // The appId variable refers to which application this callback is for.

            logger.debug("App Telemetry callback received by partner for appId:", appId);
            // This function will be invoked in regular intervals as per the request duration.
            return this.dabResponse(501, "Not implemented.");
        })
    };

    /**
     * Already implemented on partner behalf, no action needed.
     *
     * @param data interface StopApplicationTelemetryRequest extends DabRequest {
     *    appId: string;
     * }
     * @returns type StopApplicationTelemetryResponse = DabResponse
     * app-telemetry/stop
     */
    stopAppTelemetry = async (data) => {
        logger.info("> stopAppTelemetry")
        return await this.stopAppTelemetryImpl(data);
    };

    /**
     * type CheckDeviceHealthRequest = DabRequest
     * @returns interface CheckDeviceHealthResponse extends DabResponse {
     *    healthy: boolean;
     *    message?: string;
     * }
     * health-check/get
     */
    healthCheck = async () => {
        logger.info("> healthCheck")

        try {
            await this.tokenVerification();
            const response = await fetch(`https://${this.deviceIP}:11443/ext/app/runningtitle`, {
                method: "GET",
                headers: {
                    "Content-Length": 0,
                    "X-CSRF-Token": this.CSRF_Token
                }
            });
            //console.log(response);
            if (! response.ok)
                throw response;
            //console.log("response: ", response);
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            //const text = await response.text(); // {"PackageFullName":""}
            return this.dabResponse(200, {healthy: true});
        }
        catch (e) {
            console.log(e);
            return this.dabResponse(500, {healthy: false, message: e.statusText});
        }
    }

    /**
     * Note -- This is already implemented for you. No action is needed.
     * @returns {Promise<{status: number}>}
     */
    discovery = async () => {
        logger.info("> discovery")
        return this.dabResponse(200, {deviceId: this.dabDeviceID, deviceIP: this.deviceIP});
    }

    /**
     * type ListSupportedSystemSettingsRequest = DabRequest
     * @returns interface ListSupportedSystemSettingsResponse extends DabResponse {
     *    language: rfc_5646_language_tag [];
     *    outputResolution: OutputResolution [];
     *    memc: boolean;
     *    cec: boolean;
     *    lowLatencyMode: boolean;
     *    matchContentFrameRate: MatchContentFrameRate [];
     *    hdrOutputMode: HdrOutputMode [];
     *    pictureMode: PictureMode [];
     *    audioOutputMode: AudioOutputMode [];
     *    audioOutputSource: AudioOutputSource [];
     *    videoInputSource: VideoInputSource [];
     *    audioVolume: {
     *       min: int;
     *       max: int;
     *    },
     *    mute: boolean;
     *    textToSpeech: boolean;
     * }
     *
     * Please refer to DAB Specification for exact details about field formats.
     * system/settings/list
     */
    listSystemSettings = async () => {
        logger.info("> listSystemSettings")
        try {
            const response = await fetch(`https://${this.deviceIP}:11443/ext/settings`);
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            const settings = (await response.json()).Settings;
            //console.log(settings);
            function get(name, field) {
                return settings.find((e) => e.Name == name)[field];
            }

            const language = get("PreferredLanguages", "Options");
            const resolution = get("TVResolution", "Options");
            const outputResolution = [];
            for (let i = 0; i < resolution.length; i++) {
                const screenResolution = this.getScreenSize(resolution[i]);
                outputResolution.push({
                    "width": screenResolution.width,
                    "height": screenResolution.height,
                    //"frequency": frequency // no way to get data
                });
            }

            let lowLatencyMode = false;
            let disabled = get("AllowALLM", "Disabled");
            if (disabled === 'No')
                lowLatencyMode = true;

            let hdrOutputMode = "DisableHdr";
            disabled = get("AllowHDR", "Disabled");
            if (disabled === 'No')
                hdrOutputMode = "AlwaysHdr";

            const pictureMode = "Standard";

            const audioOutputMode = [];
            let audioOutputSource = [];
            disabled = get("HDMIAudio", "Disabled");
            if (disabled === 'No')
                audioOutputSource.push("HDMIAudio");

            disabled = get("OpticalAudio", "Disabled");
            if (disabled === 'No')
                audioOutputSource.push("OpticalAudio");

            if (audioOutputSource.length > 1) {
                let nameAudioSettings = "";
                const audioMutedWithHeadset = get("IsHDAudioMutedWithHeadset", "Value");
                if (audioMutedWithHeadset === 'true') {
                    // "HDMIAudio" settings is used
                    nameAudioSettings = audioOutputSource[0];
                } else {
                    // "OpticalAudio" settings is used
                    nameAudioSettings = audioOutputSource[1];
                }
                const audioOptions = get(nameAudioSettings, "Options");
                for (let i = 0; i < audioOptions.length; i++) {
                    //console.log(audioOptions[i]);
                    if (audioOptions[i] === 'Stereo')
                        audioOutputMode.push("Stereo");
                    if (audioOptions[i] === '51')
                        audioOutputMode.push("MultichannelPcm");
                    if (audioOptions[i] === '71') {
                        if (!audioOutputMode.includes('MultichannelPcm'))
                            audioOutputMode.push("MultichannelPcm");
                    }
                }
                disabled = get("AllowPassthrough", "Disabled");
                if (disabled === 'No') {
                    audioOutputMode.push("PassThrough");
                }
                if (audioOutputMode.length === 0)
                    audioOutputMode.push("Auto");

                for (let i = 0; i < audioOutputSource.length; i++) {
                    if (audioOutputSource[i].includes('HDMI'))
                        audioOutputSource[i] = 'HDMI';
                    else if (audioOutputSource[i].includes('Optical'))
                        audioOutputSource[i] = 'Optical';
                }
            }

            const textToSpeech = false;

            return this.dabResponse(200, {
                language: language,
                outputResolution: outputResolution,
                // memc: boolean, // no way to get data
                // cec: boolean, // no way to get data
                lowLatencyMode: lowLatencyMode,
                // matchContentFrameRate: MatchContentFrameRate [], // no way to get data
                hdrOutputMode: hdrOutputMode,
                pictureMode: pictureMode,
                audioOutputMode: audioOutputMode,
                audioOutputSource: audioOutputSource,
                // videoInputSource: videoInputSource [], // no way to get data
                // audioVolume: {
                //     min: int,
                //     max: int
                // },            // no way to get data
                //mute: boolean, // no way to get data
                textToSpeech: textToSpeech
            });
        }
        catch (e) {
            console.error(e);
            if (e.status === undefined && e.statusText === undefined)
                return this.dabResponse(400, "Bad Request");
            else
                return this.dabResponse(e.status, e.statusText);
            //throw e;
        }
    }

    /**
     * type GetCurrentSystemSettingsRequest = DabRequest
     * @returns interface SystemSettings {
     *    language: rfc_5646_language_tag;
     *    outputResolution: OutputResolution;
     *    memc: boolean;
     *    cec: boolean;
     *    lowLatencyMode: boolean;
     *    matchContentFrameRate: MatchContentFrameRate;
     *    hdrOutputMode: HdrOutputMode;
     *    pictureMode: PictureMode;
     *    audioOutputMode: AudioOutputMode;
     *    audioOutputSource: AudioOutputSource;
     *    videoInputSource: VideoInputSource;
     *    audioVolume: int;
     *    mute: boolean;
     *    timeZone: TimeZone;
     *    textToSpeech: boolean;
     * }
     *
     * interface GetCurrentSystemSettingsResponse extends DabResponse, SystemSettings {}
     * system/settings/get
     */
    getSystemSettings = async () => {
        logger.info("> getSystemSettings")
        try {
            const response = await fetch(`https://${this.deviceIP}:11443/ext/settings`);
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            const settings = (await response.json()).Settings;
            //console.log(settings);
            function get(name, field) {
                return settings.find((e) => e.Name == name)[field];
            }

            const language = get("PreferredLanguages", "Value");
            const resolution = get("TVResolution", "Value");
            const screenResolution = this.getScreenSize(resolution);

            let lowLatencyMode = false;
            let disabled = get("AllowALLM", "Disabled");
            if (disabled === 'No')
                lowLatencyMode = true;

            let hdrOutputMode = "DisableHdr";
            disabled = get("AllowHDR", "Disabled");
            if (disabled === 'No')
                hdrOutputMode = "AlwaysHdr";
            
            const pictureMode = "Standard";

            let audioOutputSource, nameAudioSettings = "";
            const audioMutedWithHeadset = get("IsHDAudioMutedWithHeadset", "Value");
            if (audioMutedWithHeadset === 'true') {
                // "HDMIAudio" settings is used
                nameAudioSettings = "HDMIAudio";
                audioOutputSource = "HDMI";
            } else {
                // "OpticalAudio" settings is used
                nameAudioSettings = "OpticalAudio";
                audioOutputSource = "Optical";
            }

            let audioOutputMode = get(nameAudioSettings, "Value");
            if (audioOutputMode === "DolbyDigital" || audioOutputMode === "DTS"
                || audioOutputMode === "DolbyAtmos") {
                audioOutputMode = "Stereo";
            } else if (audioOutputMode === "51" || audioOutputMode === "71"
                || audioOutputMode === "DTSX") {
                audioOutputMode = "MultichannelPcm";
            } else if (audioOutputMode === "HeadsetFormat") {
                let headsetFormat = get("HeadsetFormat", "Value");
                if (headsetFormat === "StereoHeadset" || headsetFormat === "WindowsSonicHeadset"
                    || headsetFormat === "DolbyAtmosHeadset") {
                    audioOutputMode = "Stereo";
                } else if (headsetFormat === "DTSXHeadset") {
                    audioOutputMode = "MultichannelPcm";
                }
            } else if (audioOutputMode === "Off") {
                audioOutputMode = "Off";
            }

            const textToSpeech = false;

            return this.dabResponse(200, {
                language: language,
                outputResolution: {
                    "width": screenResolution.width,
                    "height": screenResolution.height,
                    //"frequency": frequency // no way to get data
                },
                // memc: boolean, // no way to get data
                // cec: boolean, // no way to get data
                lowLatencyMode: lowLatencyMode,
                // matchContentFrameRate: MatchContentFrameRate [], // no way to get data
                hdrOutputMode: hdrOutputMode,
                pictureMode: pictureMode,
                audioOutputMode: audioOutputMode,
                audioOutputSource: audioOutputSource,
                // videoInputSource: videoInputSource [], // no way to get data
                // audioVolume: int, // no way to get data
                // mute: boolean, // no way to get data
                textToSpeech: textToSpeech
            });
        }
        catch (e) {
            console.error(e);
            if (e.status === undefined && e.statusText === undefined)
                return this.dabResponse(400, "Bad Request");
            else
                return this.dabResponse(e.status, e.statusText);
            //throw e;
        }
    }

    /**
     * @param data interface SetSystemSettingsRequest extends DabRequest {
     *    [system_setting_key: keyof SystemSettings]: [value: any];
     * }
     * @returns
     * interface SetSystemSettingsResponse extends DabResponse {
     *    [system_setting_key: keyof SystemSettings]: [value: any];
     * }
     * system/settings/set
     */
    setSystemSettings = async (data) => {
        logger.info("> setSystemSettings");
        logger.info("> ", data);

        let isCorrect = false, valueof;
        let isTurnOffPassThrough = false;
        try {
            await this.tokenVerification();
            let nameof;
            let response = await fetch(`https://${this.deviceIP}:11443/ext/settings`);
            const settings = (await response.json()).Settings;
            function get(name, field) {
                return settings.find((e) => e.Name == name)[field];
            }

            // handle "language"
            if (data.language != undefined) {
                nameof = "preferredlanguages";
                valueof = data.language;

                const language = get("PreferredLanguages", "Options");
                for (let i = 0; i < language.length; i++) {
                    //console.log(language[i]);
                    if (language[i] === valueof) {
                        //logger.info(`Value found: ${valueof}`);
                        isCorrect = true;
                        break;
                    }
                }
            }
            // handle "resolution"
            else if (data.outputResolution != undefined) {
                nameof = "tvresolution";
                valueof = data.outputResolution;

                const resolution = get("TVResolution", "Options");
                for (let i = 0; i < resolution.length; i++) {
                    //console.log(resolution[i]);
                    if (resolution[i] === valueof) {
                        //logger.info(`Value found: ${valueof}`);
                        isCorrect = true;
                        break;
                    }
                }
            }
            // handle "low latency mode"
            else if (data.lowLatencyMode != undefined) {
                nameof = "allowallm";
                if (data.lowLatencyMode === true) {
                    valueof = "True";
                    isCorrect = true;
                }
                else if (data.lowLatencyMode === false) {
                    valueof = "False";
                    isCorrect = true;
                }
                else {
                    valueof = data.lowLatencyMode;
                }
            }
            // handle "hdr output mode"
            else if (data.hdrOutputMode != undefined) {
                nameof = "allowhdr";
                if (data.hdrOutputMode === 'AlwaysHdr') {
                    valueof = "True";
                    isCorrect = true;
                }
                else if (data.hdrOutputMode === 'DisableHdr') {
                    valueof = "False";
                    isCorrect = true;
                }
                else {
                    valueof = data.hdrOutputMode;
                }
            }
            // handle "picture mode"
            else if (data.pictureMode != undefined) {
                if (data.pictureMode === 'Standard') {
                    logger.info(`< { status: 200, statusText: OK }`);
                    return this.dabResponse(200);
                }
                else if (data.pictureMode === 'Dynamic'||
                        data.pictureMode === 'Movie') {
                    logger.error(`The value is not allowed to be set`);
                    return this.dabResponse(400, `The value is not allowed to be set`);
                }
                else {
                    valueof = data.pictureMode;
                }
            }
            // handle "textToSpeech"
            else if (data.textToSpeech != undefined) {
                if (data.textToSpeech === true) {
                    logger.error(`The value unsupported on the device`);
                    return this.dabResponse(400, `The value unsupported on the device`);
                }
                else if (data.textToSpeech === false) {
                    logger.error(`The value unsupported on the device`);
                    return this.dabResponse(400, `The value unsupported on the device`);
                }
                else {
                    valueof = data.textToSpeech;
                }
            }
            // handle "audio output source"
            else if (data.audioOutputSource != undefined) {
                nameof = "ishdaudiomutedwithheadset";

                if (data.audioOutputSource === "HDMI") {
                    valueof = "True";
                    isCorrect = true;
                }
                else if (data.audioOutputSource === "Optical") {
                    valueof = "False";
                    isCorrect = true;
                }
                else {
                    valueof = data.audioOutputSource;
                }
            }
            // handle "audio output mode"
            else if (data.audioOutputMode != undefined) {
                if (data.audioOutputMode.includes('PassThrough')) {
                    nameof = "allowpassthrough";
                    if (data.audioOutputMode === 'PassThrough') {
                        valueof = "True";
                        isCorrect = true;
                    }
                    else if (data.audioOutputMode === 'turnOffPassThrough') {
                        valueof = "False";
                        isCorrect = true;
                    }
                    else {
                        valueof = data.audioOutputMode;
                    }
                } else {
                    if (data.audioOutputMode === 'Stereo' ||
                        data.audioOutputMode === 'MultichannelPcm' ||
                        data.audioOutputMode === 'Auto') {

                        if (data.audioOutputMode === 'Stereo') {
                            valueof = data.audioOutputMode;
                        } else if (data.audioOutputMode === 'MultichannelPcm') {
                            valueof = "51"; // ,or: valueof = "71";
                        } else if (data.audioOutputMode === 'Auto') {
                            valueof = "Stereo";
                        }
                        
                        let nameAudioSettings = "";
                        const audioMutedWithHeadset = get("IsHDAudioMutedWithHeadset", "Value");
                        if (audioMutedWithHeadset === 'true') {
                            logger.info("'HDMI Audio' settings is used");
                            nameof = "hdmiaudio";
                            nameAudioSettings = "HDMIAudio";
                        } else {
                            logger.info("'Optical Audio' settings is used");
                            nameof = "opticalaudio";
                            nameAudioSettings = "OpticalAudio";
                        }

                        const audioOptions = get(nameAudioSettings, "Options");
                        for (let i = 0; i < audioOptions.length; i++) {
                            //console.log(audioOptions[i]);
                            if (audioOptions[i] === valueof) {
                                //logger.info(`Value found: ${valueof}`);
                                isCorrect = true;
                                break;
                            }
                        }
                        if (isCorrect) {
                            const allowPassthrough = get("AllowPassthrough", "Value");
                            if (allowPassthrough === 'true')
                                isTurnOffPassThrough = true;
                        }
                    }
                    else {
                        valueof = data.audioOutputMode;
                    }
                }
            }

            if (!isCorrect) {
                const keyNames = Object.keys(data);
                logger.error(`This value: '${valueof}' is incorrect, for '${keyNames[0]}' options`);
                return this.dabResponse(400, `This value: '${valueof}' is incorrect, for '${keyNames[0]}' options`);
            }

            // set the setting
            console.log(nameof, valueof);
            console.log(JSON.stringify({ Value: valueof }));
            response = await fetch(`https://${this.deviceIP}:11443/ext/settings/${nameof}`, {
                method: "PUT",
                headers: {
                    "X-CSRF-Token": this.CSRF_Token,
                    "content-type": "application/json",
                },
                body: JSON.stringify({ Value: valueof })
            });
            if (! response.ok)
                throw response
            //console.log("response: ", response)
            logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
            const json = await response.json();
            if (json.RequiresReboot === 'Yes')
                this.restartDevice();
        }
        catch (e) {
            if (e.status === 403 && e.statusText === 'CSRF Token Invalid') {
                logger.error("CSRF Token Invalid! The Token is currently being updated ...");
                try {
                    if (await this.getToken()) {
                        logger.info(`The Token is now updated!`);
                        return await this.setSystemSettings(data);
                    }
                }
                catch (e) {
                    //console.error(e);
                    return this.dabResponse(e.status, e.statusText);
                }
            }
            if (e.status === 500 && e.statusText === 'Internal Server Error') {
                logger.error(`The value is not allowed to be set`);
                return this.dabResponse(400, `The value is not allowed to be set`);
            }
            console.error(e);
            return this.dabResponse(e.status, e.statusText);
        }
        if (isTurnOffPassThrough)
            await this.setSystemSettings({ audioOutputMode: "turnOffPassThrough" });
        return this.dabResponse(200);
    }

    /**
     * interface CaptureScreenshotRequest = DabRequest
     * @returns interface CaptureScreenshotResponse extends DabResponse {
     *    outputImage: string; // base64 encoded PNG image in a data URL
     * }
     * output/image
     */
    outputImage = async () => {
        logger.info("> outputImage")
         try {
            const response = await fetch(`https://${this.deviceIP}:11443/ext/screenshot`);
            const blob = await response.blob();
            const arrayBuffer = await blob.arrayBuffer();
            const buffer = Buffer.from(arrayBuffer);
            // fs.writeFileSync('image.png',
            //     buffer,
            //     console.error);
            //exec('xdg-open image.png'); // DEBUG dump

            const base64data = buffer.toString('base64');
            const dataUrl = "data:image/png;base64," + base64data;

            return this.dabResponse(200, {outputImage: dataUrl});
        }
        catch (e) {
            console.error(e);
            if (e.message === 'fetch failed') {
                logger.error(`Network connection failure on the Device. Fetch request failed...`);
                return this.dabResponse(500, "Network connection failure on the Device. Fetch request failed...");
            } else {
                logger.error(e.message);
                return this.dabResponse(e.status, e.statusText);
            }
        }
    }

    // private methods:

    // token verification
    tokenVerification = async () => {
        if (this.CSRF_Token === undefined) {
            // token refresh
            if (await this.getToken())
                logger.info(`The Token is now updated!`);
        }
    }

    // get CSRF-Token
    getToken = async () => {
        const response = await fetch(`https://${this.deviceIP}:11443/`);
        //console.log(response);
        if (! response.ok) {
            logger.error(`response getToken() failed ...`);
            return false;
        }
        let token = undefined;
        response.headers.forEach((value, name) => {
            if (name == "set-cookie") {
                let match = value.match(/CSRF-Token=(.+)/);
                if (match) {
                    token = match[1];
                    logger.debug(`Token: ${token}`);
                }
            }
        });
        if (token != undefined) {
            this.CSRF_Token = token;
            return true;
        } else {
            logger.error(`Token not found ...`);
            return false;
        }
    }

    // service functions
    describePackage = async (name, family) => {
        if (name === "YouTubeTV")
            name = "YouTube TV";
        const response = await fetch(`https://${this.deviceIP}:11443/api/app/packagemanager/packages`);
        const json = await response.json();

        let appId = undefined;
        for (let i = 0; i < json.InstalledPackages.length; i++) {
            if (json.InstalledPackages[i]["Name"] === name)
                appId = json.InstalledPackages[i][family];
        }
        console.log(`appId: ${appId}`);
        if (appId == undefined) {
            throw {
                status: 404,
                statusText: `App ${name} not found`
            };
        }
        return appId;
    }

    // set user automatically sign in (in Dev Mode)
    setUserAutoSignIn = async () => {
        let isCorrect = false;
        let username = "";
        fs.readFile('selectedUserName', 'utf8', (err, userNameData) => {
            if (!err) {
                logger.info(`readFile('selectedUserName') successful!`);
                //logger.info(`userNameData: ${userNameData}`);
                username = userNameData;
            } else {
                //console.error(err);
                logger.error(`readFile('selectedUserName') failed!`);
            }
        });
        const response = await fetch(`https://${this.deviceIP}:11443/ext/settings`);
        const settings = (await response.json()).Settings;

        function get(name, field) {
            return settings.find((e) => e.Name == name)[field];
        }
        let currentUser = get("AutoSignInUser", "Value");
        console.log("currentUser:", currentUser);
        let allUsers = get("AutoSignInUser", "Options");
        
        if (allUsers[0] != 'None' && allUsers.length > 1) {
            if (username.length > 0) {
                let result = username.indexOf("\n");
                if (result != -1) {
                    // remove all '\n' characters
                    username = username.replace(/(?:\r\n|\r|\n)/g, '');
                }
                for (let i = 0; i < allUsers.length; i++) {
                    //console.log(`allUsers[${i}]:`, allUsers[i]);
                    if (username === allUsers[i]) {
                        //logger.info(`User found: ${allUsers[i]}`);
                        isCorrect = true;
                        break;
                    }
                }
            } else {
                // set the first user in the list
                username = allUsers[0];
                isCorrect = true;
            }

            //console.log("username:", username);
            if (isCorrect) {
                if (username != currentUser) {
                    // set user automatically sign in (in Dev Mode)
                    const response = await fetch(`https://${this.deviceIP}:11443/ext/settings/autosigninuser`, {
                        method: "PUT",
                        headers: {
                            "X-CSRF-Token": this.CSRF_Token,
                            "content-type": "application/json"
                        },
                        body: JSON.stringify({ Value: username })
                    });
                    //console.log("> response: \n", response);
                    logger.info(`< { status: ${response.status}, statusText: ${response.statusText} }`);
                    if (response.ok) {
                        logger.info(`Set user: '${username}' automatically sign in (in Dev Mode)`);
                    }
                }
            } else {
                logger.error(`The username '${username}' into 'selectedUserName' file is incorrect!`);
            }
        }
    }

    // get screen resolution
    getScreenSize = (resolution) => {
        const screenResolution = {
            height: undefined,
            width: undefined
        };
        switch (resolution) {
            case '480p':
                screenResolution.height = 480;
                screenResolution.width = 640;
                break;
            case '720p':
                screenResolution.height = 720;
                screenResolution.width = 1280;
                break;
            case '1080p':
                screenResolution.height = 1080;
                screenResolution.width = 1920;
                break;
            case '1440p':
                screenResolution.height = 1440;
                screenResolution.width = 2560;
                break;
            case '2160p':
                screenResolution.height = 2160;
                screenResolution.width = 3840;
                break;
            default:
                console.log(`Resolution '${resolution}' not found!`);
        };
        return screenResolution;
    }

    // create 'starboard_arguments.txt' file
    createStarboardArguments = async (appId, contentUrl) => {
        const folderName = "arguments";
        const fileName = "starboard_arguments.txt";
        
        // get YouTube full package name id
        const fullAppId = await this.describePackage(appId, "PackageFullName");
        
        // create new folder 'arguments', on 'Xbox Device Portal'
        // in 'DevelopmentFiles\WindowsApps\GoogleInc.YouTube_1.x.xxx\content\data'
        let response = await fetch(`https://${this.deviceIP}:11443/api/filesystem/apps/folder?knownfolderid=DevelopmentFiles&newfoldername=${folderName}&packagefullname=\\&path=\\\\WindowsApps\\${fullAppId}\\content\\data`, {
            method: "POST",
            headers: {
                "Content-Length": 0,
                "X-CSRF-Token": this.CSRF_Token
            }
        });
        //console.log(response)
        if (! response.ok)
            throw response
        console.log(`Created new folder '${folderName}'`);

        const tmpFileData = ";--url=" + contentUrl + "\n";
        //console.log("tmpFileData:", tmpFileData);

        const blob = new Blob([tmpFileData]);
        const formData = new FormData();
        formData.set('file', blob, fileName);

        // create new file 'starboard_arguments.txt' in 'arguments' folder, on 'Xbox Device Portal'
        response = await fetch(`https://${this.deviceIP}:11443/api/filesystem/apps/file?knownfolderid=DevelopmentFiles&packagefullname=\\&path=\\\\WindowsApps\\${fullAppId}\\content\\data\\${folderName}&extract=false`, {
            method: "POST",
            body: formData,
            headers: {
                "X-CSRF-Token": this.CSRF_Token
            }
        });
        if (! response.ok)
            throw response
        console.log(`Created new file '${fileName}'`);
    }

    // delete 'starboard_arguments.txt' file
    deleteStarboardArguments = async (appId) => {
        const folderName = "arguments";
        const fileName = "starboard_arguments.txt";
        let fullAppId = "";
        
        if (appId === "YouTube" || appId === "YouTubeTV") {
            // get YouTube full package name id
            fullAppId = await this.describePackage(appId, "PackageFullName");
        } else {
            // use existing YouTube full package name id
            fullAppId = appId;
        }

        // delete 'starboard_arguments.txt' in 'arguments' folder, on 'Xbox Device Portal'
        const response = await fetch(`https://${this.deviceIP}:11443/api/filesystem/apps/file?knownfolderid=DevelopmentFiles&filename=${fileName}&packagefullname=\\&path=\\\\WindowsApps\\${fullAppId}\\content\\data\\${folderName}`, {
            method: "DELETE",
            headers: {
                "X-CSRF-Token": this.CSRF_Token
            }
        });
        if (! response.ok)
            throw response
        console.log(`Deleted '${fileName}' file`);
    }

}
