#pragma once
#include <math.h>

struct Leitura {
  float roll, pitch, distancia, temperatura, umidade;
};
struct Estado {
  bool imu, distancia, clima, inclinacao, obstaculo;
  bool completa() const { return imu && distancia && clima; }
  bool alerta() const { return inclinacao || obstaculo; }
  const char* classe() const {
    if (inclinacao && obstaculo) return "CRITICO";
    if (inclinacao) return "INCLINACAO";
    if (obstaculo) return "OBSTACULO";
    return completa() ? "NORMAL" : "LEITURA_INCOMPLETA";
  }
};
inline bool emFaixa(float x, float a, float b) { return isfinite(x) && x >= a && x <= b; }
inline Estado validar(Leitura x) {
  bool imu = emFaixa(x.roll,-180,180) && emFaixa(x.pitch,-180,180);
  bool distancia = emFaixa(x.distancia,2,400);  // HC-SR04. Sem eco = NAN.
  bool clima = emFaixa(x.temperatura,0,50) && emFaixa(x.umidade,20,90); // Perfil DHT11 de bancada.
  return {imu, distancia, clima, imu && (fabsf(x.roll)>=20 || fabsf(x.pitch)>=20), distancia && x.distancia<=100};
}
