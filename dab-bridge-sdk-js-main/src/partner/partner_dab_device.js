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

import {DabDeviceInterface} from "../interface/dab_device_interface.js";
import {getLogger} from "../lib/util.js";
const logger = getLogger();

import {createRequire} from "module";
const require = createRequire(import.meta.url);

var WebSocket = require('ws');

/*
 * This is a sample Partner DAB Device Bridge Implementation that shows
 * how to extend DabDeviceInterface and implement the abstract methods.
 *
 * The Bridge is responsible for constructing the PartnerDabDevice object and providing the dabDeviceId and deviceIp.
 */
export class PartnerDabDevice extends DabDeviceInterface {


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

        //Any resources, connections, or properties created in the process of confirming that your bridge implementation
        // is fully compatible with the target deviceIP must be cleaned up.
        return false;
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
    }


    /**
     * This async initialization function is called immediately after the construction of this class,
     * but before any DAB functions below are invoked.
     *
     * @param uri MQTT Broker URI that is used by the superclass init.
     * @returns super.init(uri); --> already predefined
     */
    init = async (uri) => {
        logger.info(`> info(${uri})`)
        logger.debug("Initializing in partner implementation.");
        // Use in-built logger to send .info() .debug() or .error() messages.

        // Instantiate any websockets, connections, and other persistent properties needed to handle DAB requests.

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
        logger.info(``> listSupportedOperations``)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> deviceInfo`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> listApps`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> launchApp(${data})`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> launchWithContent(${data})`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> getAppState(${data})`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> exitApp(${data})`)
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * type RestartDeviceRequest = DabRequest
     * @returns type RestartDeviceResponse = DabResponse
     * system/restart
     */
    restartDevice = async () => {
        logger.info(``> restartDevice``)
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * all supported keycodes
     */
    keyboardKeyCodes = {
        "KEY_BACKSPACE": {code: 8, name: "Backspace"}, "KEY_TAB": {code: 9, name: "Tab"},
        "KEY_ENTER": {code: 13, name: "Enter"},
        "KEY_SHIFT": {code: 16, name: "Shift"}, "KEY_CONTROL": {code: 17, name: "Control"},
        "KEY_ALT": {code: 18, name: "Alt"}, "KEY_PAUSE": {code: 19, name: "Pause"},
        "KEY_CAPSLOCK": {code: 20, name: "CapsLock"}, "KEY_EXIT": {code: 27, name: "Escape"},
        "KEY_SPACE": {code: 32, name: "Space"}, "KEY_PAGE_UP": {code: 33, name: "PageUp"},
        "KEY_PAGE_DOWN": {code: 34, name: "PageDown"}, "KEY_END": {code: 35, name: "End"},
        "KEY_HOME": {code: 36, name: "Home"}, "KEY_LEFT": {code: 37, name: "ArrowLeft"},
        "KEY_UP": {code: 38, name: "ArrowUp"}, "KEY_RIGHT": {code: 39, name: "ArrowRight"},
        "KEY_DOWN": {code: 40, name: "ArrowDown"}, "KEY_PRINT": {code: 42, name: "Print"},
        "KEY_INSERT": {code: 45, name: "Insert"}, "KEY_DELETE": {code: 46, name: "Delete"},
        "KEY_0": {code: 48, name: "0"}, "KEY_1": {code: 49, name: "1"}, "KEY_2": {code: 50, name: "2"},
        "KEY_3": {code: 51, name: "3"}, "KEY_4": {code: 52, name: "4"}, "KEY_5": {code: 53, name: "5"},
        "KEY_6": {code: 54, name: "6"}, "KEY_7": {code: 55, name: "7"}, "KEY_8": {code: 56, name: "8"},
        "KEY_9": {code: 57, name: "9"},
        "KEY_CUSTOM_A": {code: 65, name: "A"}, "KEY_CUSTOM_B": {code: 66, name: "B"},
        "KEY_CUSTOM_C": {code: 67, name: "C"}, "KEY_CUSTOM_D": {code: 68, name: "D"},
        "KEY_CUSTOM_E": {code: 69, name: "E"}, "KEY_CUSTOM_F": {code: 70, name: "F"},
        "KEY_CUSTOM_G": {code: 71, name: "G"}, "KEY_CUSTOM_H": {code: 72, name: "H"},
        "KEY_CUSTOM_I": {code: 73, name: "I"}, "KEY_CUSTOM_J": {code: 74, name: "J"},
        "KEY_CUSTOM_K": {code: 75, name: "K"}, "KEY_CUSTOM_L": {code: 76, name: "L"},
        "KEY_CUSTOM_M": {code: 77, name: "M"}, "KEY_CUSTOM_N": {code: 78, name: "N"},
        "KEY_CUSTOM_O": {code: 79, name: "O"}, "KEY_CUSTOM_P": {code: 80, name: "P"},
        "KEY_CUSTOM_Q": {code: 81, name: "Q"}, "KEY_CUSTOM_R": {code: 82, name: "R"},
        "KEY_CUSTOM_S": {code: 83, name: "S"}, "KEY_CUSTOM_T": {code: 84, name: "T"},
        "KEY_CUSTOM_U": {code: 85, name: "U"}, "KEY_CUSTOM_V": {code: 86, name: "V"},
        "KEY_CUSTOM_W": {code: 87, name: "W"}, "KEY_CUSTOM_X": {code: 88, name: "X"},
        "KEY_CUSTOM_Y": {code: 89, name: "Y"}, "KEY_CUSTOM_Z": {code: 90, name: "Z"},
        "KEY_META": {code: 91, name: "Meta"}, 
        "KEY_NUMLOCK": {code: 144, name: "NumLock"}, "KEY_SCROLLLOCK": {code: 145, name: "ScrollLock"},
        "KEY_MEDIA_TRACK_NEXT": {code: 176, name: "MediaTrackNext"},
        "KEY_MEDIA_TRACK_PREVIOUS": {code: 177, name: "MediaTrackPrevious"},
        "KEY_STOP": {code: 178, name: "MediaStop"},
        "KEY_PLAY_PAUSE": {code: 179, name: "MediaPlayPause"},
        "KEY_MUTE": {code: 181, name: "AudioVolumeMute"},
        "KEY_VOLUME_DOWN": {code: 182, name: "AudioVolumeDown"},
        "KEY_VOLUME_UP": {code: 183, name: "AudioVolumeUp"}
    };

    /**
     * type ListSupportedKeysRequest = DabRequest
     * @returns interface ListSupportedKeysResponse extends DabResponse {
     *    keyCodes: string [];
     * }
     * input/key/list
     */
    listSupportedKeys = async (data) => {
        logger.info(`> listSupportedKeys(${data})`)
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * @param data interface SendKeyPressRequest extends DabRequest {
     *    keyCode: string;
     * }
     * @returns type SendKeyPressResponse = DabResponse
     * input/key-press
     */
    keyPress = async (data) => {
        logger.info(`> keyPress(${data})`)

        let button = data.keyCode;
        console.log(button);
        if (button in this.keyboardKeyCodes) {
            const keyboardButton = this.keyboardKeyCodes[button];
            this.devTools.PressKeyboardKey(keyboardButton.code, keyboardButton.name);
            return this.dabResponse(200);        
        } else {
            console.log(`Button '${button}' is missing from keyboardKeyCodes`);
            return this.dabResponse(400, `Unsupported key ${button}`);
        }
    }

    /**
     * @param data interface SendLongKeyPressRequest extends DabRequest {
     *    keyCode: string;
     *    durationMs: int;
     * }
     * @returns type SendLongKeyPressResponse = DabResponse
     * input/long-key-press
     */
    keyPressLong = async (data) => {
        logger.info(`> keyPressLong(${data})`)

        let button = data.keyCode;
        let duration = data.durationMs || 1000;
        console.log(button, duration);
        if (button in this.keyboardKeyCodes) {
            const keyboardButton = this.keyboardKeyCodes[button];
            await this.devTools.PressKeyboardKeyLong(keyboardButton.code, keyboardButton.name);
            return this.dabResponse(200);        
        } else {
            console.log(`Button '${button}' is missing from keyboardKeyCodes`);
            return this.dabResponse(400, `Unsupported key ${button}`);
        }
    }

    /**
     *
     * @param data interface SendVoiceAsTextRequest extends DabRequest {
     *    requestText: string;
     *    voiceSystem: string;
     * }
     * @returns type SendVoiceAsTextResponse = DabResponse
     * voice/send-text
     */
    sendVoiceText = async (data) => {
        logger.info(`> sendVoiceText(${data})`)

        this.usesLetters = true;
        this.devTools.PressButton("SWITCH TO SEARCH");
        await new Promise(r => setTimeout(r, 1000));
        try {
            let text = data.requestText || "";
            this.devTools.PressButton("CLEAR");
            this.wait();
            for (var i = 0; i < text.length; i++) {
                let ch = text[i];
                if (this.usesLetters) {
                    if (ch.match(/^[^a-zA-Z-'\s]+$/)) {
                        // uses numbers, "&", "#", "!", "?", ..., etc.
                        // except letters, "-", "'" and space
                        this.usesLetters = false;
                        this.devTools.PressButton("&123");
                        await new Promise(r => setTimeout(r, 700));
                    }
                } else {
                    if (ch.match(/[a-zA-Z-']/)) {
                        // uses any letters, "-" and "'"
                        this.usesLetters = true;
                        this.devTools.PressButton("ABC");
                        await new Promise(r => setTimeout(r, 700));
                    }
                }
                console.log(ch)
                this.devTools.PressButton(ch);
                await new Promise(r => setTimeout(r, 700));
            }
            if (!this.usesLetters) {
                // at the end return the text panel
                this.usesLetters = true;
                this.devTools.PressButton("ABC");
                await new Promise(r => setTimeout(r, 700));
            }
            this.wait();
            this.devTools.PressButton("SEARCH");
            this.wait();

            return this.dabResponse(200);
        }
        catch (e) {
             return this.dabResponse(e.status || 500, e.statusText || e);
        }
    }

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
        logger.info(`> sendVoiceAudio(${data})`)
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
        logger.info(``> voiceList``)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> voiceSet(${data})`)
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
        logger.info(`> startDeviceTelemetry(${data})`)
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
        logger.info(`> stopDeviceTelemetry`)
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
        logger.info(`> startAppTelemetry(${data})`)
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
        logger.info(`> stopAppTelemetry(${data})`)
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
        logger.info(`> healthCheck`)
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * Note -- This is already implemented for you. No action is needed.
     * @returns {Promise<{status: number}>}
     */
    discovery = async () => {
        logger.info(`> discovery`)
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
        logger.info(`> listSystemSettings`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> getSystemSettings`)
        return this.dabResponse(501, "Not implemented.");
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
        logger.info(`> setSystemSettings(${data})`)
        return this.dabResponse(501, "Not implemented.");
    }

    /**
     * interface CaptureScreenshotRequest = DabRequest
     * @returns interface CaptureScreenshotResponse extends DabResponse {
     *    outputImage: string; // base64 encoded PNG image in a data URL
     * }
     * output/image
     */
    outputImage = async () => {
        logger.info(`> outputImage`)
        return this.dabResponse(501, "Not implemented.");
    }

    // private methods
    ws = undefined
    wsid = 1
    contextId = 1
    setupCobaltConnection = (ip, port) => {
        this.ws = new WebSocket(`ws://${ip}:${port}/devtools/page/cobalt`);
        this.ws.on('error', console.error);
        this.wsid = 1;
    }

    send = (json) => {
        json.id = this.wsid++;
        this.ws.send(JSON.stringify(json));
    }
    wait = () => {
        this.ws.send(JSON.stringify({
            "id": this.wsid++,
            "method":"Runtime.evaluate",
            "params":{
                "expression": "(async function(){ await 1; })()",
                "contextId": this.contextId,
                "throwOnSideEffect": false,
                "disableBreaks": true
            }
        }))
    }
    setupChromeDevTools = async () => {
        this.send({"id":1,  "method":"Network.enable","params":{"maxPostDataSize":65536}})
        this.send({"id":2,  "method":"Page.enable"})
        this.send({"id":3,  "method":"Page.getResourceTree"})
        this.send({"id":4,  "method":"Runtime.enable"})
        this.send({"id":5,  "method":"Profiler.enable"})
        this.send({"id":6,  "method":"Debugger.enable","params":{"maxScriptsCacheSize":10000000}})
        this.send({"id":7,  "method":"Debugger.setPauseOnExceptions","params":{"state":"none"}})
        this.send({"id":8,  "method":"Debugger.setAsyncCallStackDepth","params":{"maxDepth":32}})
        this.send({"id":9,  "method":"DOM.enable"})
        this.send({"id":10, "method":"CSS.enable"})
        this.send({"id":11, "method":"Overlay.enable"})
        this.send({"id":12, "method":"Overlay.setShowViewportSizeOnResize","params":{"show":true}})
        this.send({"id":13, "method":"Emulation.setEmulatedMedia","params":{"media":"","features":[{"name":"prefers-color-scheme","value":""},{"name":"prefers-reduced-motion","value":""}]}})
        this.send({"id":14, "method":"Log.enable"})
        this.send({"id":15, "method":"Log.startViolationsReport","params":{"config":[{"name":"longTask","threshold":200},{"name":"longLayout","threshold":30},{"name":"blockedEvent","threshold":100},{"name":"blockedParser","threshold":-1},{"name":"handler","threshold":150},{"name":"recurringHandler","threshold":50},{"name":"discouragedAPIUse","threshold":-1}]}})
        this.send({"id":16, "method":"ServiceWorker.enable"})
        this.send({"id":17, "method":"Inspector.enable"})
        this.send({"id":18, "method":"Target.setAutoAttach","params":{"autoAttach":true,"waitForDebuggerOnStart":true,"flatten":true}})
        this.send({"id":19, "method":"Target.setDiscoverTargets","params":{"discover":true}})
        this.send({"id":20, "method":"Target.setRemoteLocations","params":{"locations":[{"host":"localhost","port":9229}]}})
        this.send({"id":21, "method":"Runtime.getIsolateId"})
        this.send({"id":22, "method":"Debugger.setBlackboxPatterns","params":{"patterns":[]}})
        this.send({"id":23, "method":"Runtime.runIfWaitingForDebugger"})
        this.send({"id":24, "method":"Page.setAdBlockingEnabled","params":{"enabled":false}})
        this.send({"id":25, "method":"Emulation.setFocusEmulationEnabled","params":{"enabled":false}})

        this.wait();
        this.devTools.Evaluate(`
            var dispatchMouseEvent = function(target, var_args) {
                var e = document.createEvent("MouseEvents");
                e.initEvent.apply(e, Array.prototype.slice.call(arguments, 1));
                target.dispatchEvent(e);
            };`);
        this.wait();
    }

    // Cobalt Dev Tools
    devTools = {
        Redirect: (url) => {
            url = decodeURIComponent(url.replaceAll("%25", "%"))
            console.log("redirect url: ", url)
            this.send({
                "method":"Runtime.evaluate",
                "params":{
                    "expression": `location.replace(\"${url}\")\n`,
                    "includeCommandLineAPI": true,
                    "contextId": this.contextId,
                    //"generatePreview": true,
                    "userGesture": false,
                    "awaitPromise": false,
                    "throwOnSideEffect": false, // was: true
                    "timeout": 500,
                    "disableBreaks": false // was: true
                }
            });
            this.wait();
        },
        Evaluate: (expression) => {
            this.send({
                "method":"Runtime.evaluate",
                "params":{
                    "expression": expression,
                    "includeCommandLineAPI": true,
                    "contextId": this.contextId,
                    //"generatePreview": true,
                    "userGesture": false,
                    "awaitPromise": false,
                    "throwOnSideEffect": false, // was: true
                    "timeout": 500,
                    "disableBreaks": false // was: true
                }
            });
        },
        PressButton: (name) => {
            let click = (className, id) => {
                console.info(`cls = ${className}, Id = ${id}`)
                this.devTools.Evaluate(`{
                    console.log("evaluating");
                    let button = document.body.getElementsByClassName(\"${className}\")[${id}];
                    dispatchMouseEvent(button, 'mouseover', true, true);
                    dispatchMouseEvent(button, 'mousedown', true, true);
                    dispatchMouseEvent(button, 'click', true, true);
                    dispatchMouseEvent(button, 'mouseup', true, true);
                    }`);
                this.wait();
            }
            const button = this.getButtonArtifacts(name);
            if (button.className != undefined &&
                button.id != undefined)
                click(button.className, button.id);
        },
        PressKeyboardKey: (keycode, char) => {
            let keyboardevent = (type) => `new KeyboardEvent("${type}", {
                bubbles: true,
                cancelable: true,
                key: "${char}",
                code: "${char}",
                which: ${keycode},
                keyCode: ${keycode},
            });`;
            this.devTools.Evaluate(`{
                let kd = ${keyboardevent("keydown")};
                let kp = ${keyboardevent("keypress")};
                let ku = ${keyboardevent("keyup")};
                document.dispatchEvent(kd);
                document.dispatchEvent(kp);
                document.dispatchEvent(ku);
            }`);
            this.wait();
        },
        PressKeyboardKeyLong: async (keycode, char, duration) => {
            let keyboardevent = (type) => `new KeyboardEvent("${type}", {
                bubbles: true,
                cancelable: true,
                key: "${char}",
                code: "${char}",
                which: ${keycode},
                keyCode: ${keycode},
            });`;
            const keyUpDelay = () => {
                this.devTools.Evaluate(`{
                    let ku = ${keyboardevent("keyup")};
                    document.dispatchEvent(ku);
                }`);
            };
            this.devTools.Evaluate(`{
                let kd = ${keyboardevent("keydown")};
                let kp = ${keyboardevent("keypress")};
                document.dispatchEvent(kd);
                document.dispatchEvent(kp);
            }`);
            setTimeout(keyUpDelay, duration);
            this.wait();
        }
    }

    // Get application state from DevTools state
    getApplicationState = async () => {
        let appState = undefined;
        if (this.ws) {
            if (this.ws.readyState === WebSocket.OPEN) {
                appState = "FOREGROUND";
            } else if (this.ws.readyState === WebSocket.CLOSED) {
                appState = "STOPPED";
            } else if (this.ws.readyState === WebSocket.CLOSING) {
                appState = "BACKGROUND";
            }
        }
        return appState;
    }

    // Get button class name and button id
    getButtonArtifacts = (name) => {
        const button = {
            className: undefined,
            id: undefined
        };
        if (name.length === 1) {
            let numberOfSymbol = undefined;
            if (name === " ") {
                button.className = "yt-keyboard-key--action-key-text";
                numberOfSymbol = 1;
            } else {
                if (this.usesLetters) {
                    // any letter, or "-", or "'"
                    button.className = "yt-keyboard-key";
                    numberOfSymbol = name.toLowerCase().charCodeAt(0) - 97;
                    if (numberOfSymbol >= 7 && numberOfSymbol <= 13)
                        numberOfSymbol += 1;
                    else if (numberOfSymbol >= 14 && numberOfSymbol <= 20)
                        numberOfSymbol += 2;
                    else if (numberOfSymbol >= 21 && numberOfSymbol <= 25)
                        numberOfSymbol += 3;
                    // two symbols: "-" and "'"
                    if (numberOfSymbol === -52)
                        numberOfSymbol = 29;
                    if (numberOfSymbol === -58)
                        numberOfSymbol = 30;
                } else {
                    // number, "&", "#", "!", "?", ..., etc.
                    button.className = "yt-keyboard-key";
                    const codes = {
                        "1": 0, "2": 1, "3": 2, "&": 3, "#": 4, "(": 5, ")": 6,
                        "4": 8, "5": 9, "6": 10, "@": 11, "!": 12, "?": 13, ":": 14,
                        "7": 16, "8": 17, "9": 18, ".": 19, "-": 20, "_": 21, "\"": 22, 
                        "0": 23, "/": 24, "$": 25, "%": 26, "+": 27, "[": 28, "]": 29
                    };
                    numberOfSymbol = codes[name];
                }
            }
            if (numberOfSymbol != undefined) {
                button.id = numberOfSymbol;
            } else {
                console.log(`numberOfSymbol '${numberOfSymbol}' not found!`);
            }
        } else if (name.length > 1) {
            switch (name) {
                case "SWITCH TO SEARCH":
                    button.className = "ytlr-guide-entry-renderer";
                    button.id = 0;
                    break;

                case "&123":
                    button.className = "yt-keyboard-key";
                    button.id = 15;
                    break;
                case "ABC":
                    button.className = "yt-keyboard-key";
                    button.id = 15;
                    break;
                case "SPACE":
                    button.className = "yt-keyboard-key--action-key-text";
                    button.id = 1;
                    break;
                case "CLEAR":
                    button.className = "yt-keyboard-key--action-key-text";
                    button.id = 2;
                    break;
                case "SEARCH":
                    button.className = "yt-keyboard-key--action-key-text";
                    button.id = 3;
                    break;
                default:
                    console.log(`This button name '${name}' not found!`);
            };
        }
        return button;
    }
}
