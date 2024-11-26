# DAB Xbox Adapter

This software is a DAB Xbox Adapter that enables compatibility with [DAB 2.0 specification](https://getdab.org/).


## Prerequisites

* [Xbox Developer Mode](https://learn.microsoft.com/en-us/previous-versions/windows/uwp/xbox-apps/devkit-activation) must be activated
* Xbox must be available over LAN.
* Xbox ports 11443 and 9222 must not be blocked by firewall.

This version uses Xbox Device Portal API and Cobalt DevTools.

## Usage

Please follow regular [DAB usage instructions](README.md).

## Device ID

The Xbox Device ID is specified by DAB and is in format `dab:a5927f45-1776-4939-acf0-fe03abf06a66@mqtt://127.0.0.1`. Where "a5927f45-1776-4939-acf0-fe03abf06a66" is a unique GUID (may be and will be changed every DAB Bridge run), "127.0.0.1" is an IP of MQTT Broker (usually Mosquitto).

## DAB Operations Currently Supported

This version supports the following DAB operations:

| Request Topic                    | Supported |
|----------------------------------|-----------|
| operations/list                  | Yes       |
| applications/list                | Yes       |
| applications/launch              | Yes       |
| applications/launch-with-content | Yes       |
| applications/get-state           | Yes       |
| applications/exit                | Yes       |
| device/info                      | Yes [*](#note_1) |
| system/restart                   | Yes       |
| system/settings/list             | Yes [*](#note_2) |
| system/settings/get              | Yes [*](#note_2) |
| system/settings/set              | Yes [*](#note_2) |
| input/key/list                   | Yes       |
| input/key-press                  | Yes       |
| input/long-key-press             | Yes       |
| output/image                     | Yes       |
| device-telemetry/start           | Yes       |
| device-telemetry/stop            | Yes       |
| app-telemetry/start              | Yes       |
| app-telemetry/stop               | Yes       |
| health-check/get                 | Yes       |
| messages                         | Yes       |
| voice/list                       | Yes       |
| voice/set                        | -         |
| voice/send-text                  | Yes       |
| voice/send-audio                 | -         |
| version                          | Yes       |

#### note 1
All but `chipset` and `uptimeSince`.

#### note 2
Only `language`, `outputResolution`, `lowLatencyMode`, `hdrOutputMode`, `pictureMode`, `audioOutputMode`, `audioOutputSource`, `textToSpeech` are supported.

