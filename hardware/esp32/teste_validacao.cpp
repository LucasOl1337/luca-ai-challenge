#include <cassert>
#include <cstdio>
#include <cstring>
#include "LucaSensores/validacao.h"
int main() {
  struct Caso { const char* nome; Leitura x; const char* classe; bool completa; bool alerta; };
  const Caso casos[] = {
    {"normal",         {2,3,180,24,55}, "NORMAL", true, false},
    {"obstaculo",      {2,3,100,24,55}, "OBSTACULO", true, true},
    {"inclinacao",     {-20,3,180,24,55}, "INCLINACAO", true, true},
    {"dois riscos",    {2,21,45,24,55}, "CRITICO", true, true},
    {"sem eco",        {2,3,NAN,24,55}, "LEITURA_INCOMPLETA", false, false},
    {"clima invalido", {2,3,150,24,101}, "LEITURA_INCOMPLETA", false, false},
    {"falha IMU com obstaculo", {NAN,3,45,24,55}, "OBSTACULO", false, true},
    {"distancia abaixo do minimo", {2,3,1.8,24,55}, "LEITURA_INCOMPLETA", false, false},
  };
  for (const auto& c:casos) {
    const auto e=validar(c.x);
    assert(std::strcmp(c.classe,e.classe())==0);
    assert(e.completa()==c.completa && e.alerta()==c.alerta);
    std::printf("%s -> %s | completa=%s | buzzer=%s\n", c.nome,e.classe(),e.completa()?"sim":"nao",e.alerta()?"ligado":"desligado");
  }
}
