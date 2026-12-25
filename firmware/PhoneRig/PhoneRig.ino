// OpenPhoneRig v0.1 | ElectroDragon NWI1249 + OV2640
#include <Arduino.h>
#include <WiFi.h>
#include <WebSocketsClient.h>
#include <esp_camera.h>
#include <time.h>
#include "config.h"

WebSocketsClient socketClient;
String requestId;
bool started = false;
bool hadWiFi = false;
uint32_t lastWiFiAttempt = 0;

bool initCamera() {
  if (!psramFound()) {
    Serial.println("[camera] no PSRAM. Select OPI PSRAM in Tools.");
    return false;
  }
  // https://w2.electrodragon.com/Board-dat/NWI/NWI1249-dat/NWI1249-dat.md
  camera_config_t cfg = {};
  cfg.ledc_channel = LEDC_CHANNEL_0;
  cfg.ledc_timer = LEDC_TIMER_0;
  cfg.pin_pwdn = -1;
  cfg.pin_reset = -1;
  cfg.pin_xclk = 15;
  cfg.pin_sccb_sda = 4;
  cfg.pin_sccb_scl = 5;
  cfg.pin_d0 = 11;
  cfg.pin_d1 = 9;
  cfg.pin_d2 = 8;
  cfg.pin_d3 = 10;
  cfg.pin_d4 = 12;
  cfg.pin_d5 = 18;
  cfg.pin_d6 = 17;
  cfg.pin_d7 = 16;
  cfg.pin_vsync = 6;
  cfg.pin_href = 7;
  cfg.pin_pclk = 13;
  cfg.xclk_freq_hz = 20000000;
  cfg.pixel_format = PIXFORMAT_JPEG;
  cfg.frame_size = FRAMESIZE_UXGA;
  cfg.jpeg_quality = 10;
  cfg.fb_count = 1;
  cfg.grab_mode = CAMERA_GRAB_WHEN_EMPTY;
  cfg.fb_location = CAMERA_FB_IN_PSRAM;
  esp_err_t result = esp_camera_init(&cfg);
  if (result != ESP_OK) {
    Serial.printf("[camera] init failed 0x%x\n", result);
    return false;
  }
  Serial.println("[camera] ready 1600x1200 JPEG");
  return true;
}

void onSocket(WStype_t type, uint8_t *data, size_t length) {
  if (type == WStype_CONNECTED) Serial.println("[ws] connected");
  if (type == WStype_DISCONNECTED) {
    requestId = "";
    Serial.println("[ws] disconnected");
  }
  if (type != WStype_TEXT || length != 24 || memcmp(data, "capture:", 8) != 0) return;
  for (size_t i = 8; i < length; ++i) {
    if (!isxdigit(data[i])) return;
  }
  if (!requestId.length()) requestId = String((char *)data + 8, 16);
}

void capture(const String &id) {
  // With one framebuffer, the queued JPEG can predate the request.
  camera_fb_t *queued = esp_camera_fb_get();
  if (queued) esp_camera_fb_return(queued);
  camera_fb_t *frame = esp_camera_fb_get();
  if (!frame || frame->format != PIXFORMAT_JPEG || frame->len > 2 * 1024 * 1024) {
    if (frame) esp_camera_fb_return(frame);
    String error = "error:" + id;
    socketClient.sendTXT(error);
    Serial.println("[camera] capture failed");
    return;
  }
  String header = "frame:" + id;
  bool sent = socketClient.sendTXT(header) && socketClient.sendBIN(frame->buf, frame->len);
  Serial.printf("[camera] %s %u bytes\n", sent ? "sent" : "failed", (unsigned)frame->len);
  esp_camera_fb_return(frame);
  if (!sent) socketClient.disconnect();
}

void setup() {
  Serial.begin(115200);
  Serial.println("OpenPhoneRig | camera");
  if (!initCamera()) {
    delay(10000);
    ESP.restart();
    return;
  }
  WiFi.persistent(false);
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  lastWiFiAttempt = millis();
  socketClient.onEvent(onSocket);
  socketClient.setReconnectInterval(3000);
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    if (hadWiFi) {
      hadWiFi = false;
      requestId = "";
      if (started) socketClient.disconnect();
      Serial.println("[wifi] disconnected");
    }
    if (millis() - lastWiFiAttempt > 15000) {
      lastWiFiAttempt = millis();
      WiFi.reconnect();
    }
    delay(50);
    return;
  }
  if (!hadWiFi) {
    Serial.println("[wifi] connected");
    hadWiFi = true;
#if RIG_TLS
    configTime(0, 0, "pool.ntp.org", "time.google.com");
    Serial.println("[tls] waiting for clock");
#endif
  }
  if (!started) {
#if RIG_TLS
    if (time(nullptr) < 1700000000) { delay(100); return; }
    socketClient.beginSslWithCA(RIG_HOST, RIG_PORT, "/device", RIG_CA, "");
#else
    socketClient.begin(RIG_HOST, RIG_PORT, "/device", "");
#endif
    socketClient.setExtraHeaders("Authorization: Bearer " DEVICE_TOKEN);
    started = true;
  }
  socketClient.loop();
  if (requestId.length() && socketClient.isConnected()) {
    String id = requestId;
    requestId = "";
    capture(id);
  }
  delay(2);
}
