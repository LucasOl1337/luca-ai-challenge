// Sprint 4: revisa o firmware de bancada da SP3. Pinos do protótipo preservados.
#include <Wire.h>
#include <Adafruit_MPU6050.h>
#include <Adafruit_Sensor.h>
#include <DHT.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include "validacao.h"
#if __has_include("config_local.h")
#include "config_local.h"
#else
#define WIFI_SSID ""
#define WIFI_SENHA ""
#define API_URL ""
#endif

constexpr int BUZZER=4, TRIG=5, ECHO=18, CLIMA=33;
Adafruit_MPU6050 mpu;
DHT dht(CLIMA,DHT11);
bool mpuPronto=false, climaTentado=false;
unsigned long climaEm=0;
float t=NAN, u=NAN, zeroRoll=NAN, zeroPitch=NAN;

void angulos(const sensors_event_t& a,float& roll,float& pitch) {
  roll=atan2f(a.acceleration.y,a.acceleration.x)*180.0f/PI;
  pitch=atan2f(a.acceleration.z,hypotf(a.acceleration.x,a.acceleration.y))*180.0f/PI;
}

float distanciaCm() {
  digitalWrite(TRIG,LOW); delayMicroseconds(2);
  digitalWrite(TRIG,HIGH); delayMicroseconds(10); digitalWrite(TRIG,LOW);
  const auto us=pulseIn(ECHO,HIGH,30000);
  return us ? us*0.01715f : NAN;
}

void campo(String& json,const char* chave,float v,bool valido) {
  json+='"'; json+=chave; json+="\":";
  json+=valido && isfinite(v) ? String(v,2) : String("null");
  json+=',';
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER,OUTPUT); pinMode(TRIG,OUTPUT); pinMode(ECHO,INPUT);
  digitalWrite(BUZZER,LOW);
  Wire.begin(21,22); dht.begin();
  mpuPronto=mpu.begin();
  if(mpuPronto) {
    float sr=0,sp=0; int n=0;
    for(int i=0;i<25;++i) {
      sensors_event_t a{},g{},tmp{};
      if(mpu.getEvent(&a,&g,&tmp)) {
        float r,p; angulos(a,r,p);
        if(isfinite(r)&&isfinite(p)){sr+=r;sp+=p;++n;}
      }
      delay(20);
    }
    if(n>=20){zeroRoll=sr/n; zeroPitch=sp/n;} else mpuPronto=false;
  }
  if(!mpuPronto) Serial.println("ERRO MPU6050: sensor ausente ou calibracao insuficiente.");
  if(WIFI_SSID[0]) { WiFi.mode(WIFI_STA); WiFi.setAutoReconnect(true); WiFi.begin(WIFI_SSID,WIFI_SENHA); }
}

void loop() {
  const unsigned long agora=millis();
  if(!climaTentado || agora-climaEm>=2000) {
    climaTentado=true; climaEm=agora; t=dht.readTemperature(); u=dht.readHumidity();
  }
  sensors_event_t a{},g{},tmp{};
  bool amostraImu=mpuPronto && mpu.getEvent(&a,&g,&tmp);
  float r=NAN,p=NAN;
  if(amostraImu){angulos(a,r,p);r=remainderf(r-zeroRoll,360.0f);p-=zeroPitch;}
  if(!isfinite(g.gyro.x)||!isfinite(g.gyro.y)||!isfinite(g.gyro.z)||
     !isfinite(a.acceleration.x)||!isfinite(a.acceleration.y)||!isfinite(a.acceleration.z)) r=p=NAN;
  // O alerta e o coletor usam a mesma precisão publicada (duas casas).
  auto cent=[](float v){return roundf(v*100)/100;};
  const Leitura x{cent(r),cent(p),cent(distanciaCm()),cent(t),cent(u)};
  const Estado status=validar(x);
  // O alerta não depende de internet ou de todos os sensores válidos.
  if(status.alerta()) tone(BUZZER,2000); else noTone(BUZZER);
  if(!status.imu) Serial.println("ERRO MPU6050: inclinacao invalida.");
  if(!status.distancia) Serial.println("ERRO HC-SR04: sem eco ou fora de 2 a 400 cm.");
  if(!status.clima) Serial.println("ERRO DHT11: falha ou fora da faixa de bancada.");
  String json="{\"equipamento\":\"TRATOR_001\",\"operacao\":\"CAMPO\",";
  campo(json,"roll",x.roll,status.imu); campo(json,"pitch",x.pitch,status.imu);
  campo(json,"distancia",x.distancia,status.distancia); campo(json,"temperatura",x.temperatura,status.clima);
  campo(json,"umidade",x.umidade,status.clima);
  campo(json,"aceleracaoX",a.acceleration.x,status.imu); campo(json,"aceleracaoY",a.acceleration.y,status.imu);
  campo(json,"aceleracaoZ",a.acceleration.z,status.imu); campo(json,"rotacaoX",g.gyro.x,status.imu);
  campo(json,"rotacaoY",g.gyro.y,status.imu); campo(json,"rotacaoZ",g.gyro.z,status.imu);
  json+="\"riscoInclinacao\":"; json+=status.inclinacao?"true":"false";
  json+=",\"riscoColisao\":"; json+=status.obstaculo?"true":"false";
  json+=",\"leituraCompleta\":"; json+=status.completa()?"true":"false";
  json+=",\"classificacao\":\""; json+=status.classe(); json+="\"}";
  Serial.println(json);
  static unsigned long ultimoEnvio=0;
  if(API_URL[0] && WiFi.status()==WL_CONNECTED && agora-ultimoEnvio>=2000){
    ultimoEnvio=agora; HTTPClient req; req.setConnectTimeout(750);req.setTimeout(750);
    if(req.begin(API_URL)) {
      req.addHeader("Content-Type","application/json");
      Serial.printf("HTTP telemetria: %d\n",req.POST(json)); req.end();
    }
  }
  delay(350);
}
