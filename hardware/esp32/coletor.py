"""Coletor HTTP para rede de laboratório. Sem internet e sem dados reais."""
import argparse
import csv
from datetime import datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
import json
from math import isfinite
from pathlib import Path
from zoneinfo import ZoneInfo

MEDIDAS = {'roll':(-180,180),'pitch':(-180,180),'distancia':(2,400),'temperatura':(0,50),'umidade':(20,90)}
BOOL = ('riscoInclinacao','riscoColisao','leituraCompleta')

def validar(d):
    if not isinstance(d,dict) or d.get('operacao')!='CAMPO' or d.get('equipamento')!='TRATOR_001':
        raise ValueError('Equipamento/operação fora do perfil de bancada')
    if any(type(d.get(k)) is not bool for k in BOOL) or any(k not in d for k in MEDIDAS):
        raise ValueError('Campos de leitura obrigatórios')
    for k,(a,b) in MEDIDAS.items():
        v=d[k]
        if v is not None and (type(v) not in (float,int) or not a<=v<=b or not isfinite(v)):
            raise ValueError(f'{k} fora da faixa')
    if (d['roll'] is None) != (d['pitch'] is None) or (d['temperatura'] is None) != (d['umidade'] is None):
        raise ValueError('Grupo de medidas parcialmente válido')
    completo=all(d[k] is not None for k in MEDIDAS)
    incl=d['roll'] is not None and max(abs(d['roll']),abs(d['pitch']))>=20
    obst=d['distancia'] is not None and d['distancia']<=100
    classe='CRITICO' if incl and obst else 'INCLINACAO' if incl else 'OBSTACULO' if obst else 'NORMAL' if completo else 'LEITURA_INCOMPLETA'
    if [d[k] for k in BOOL] != [incl,obst,completo] or d.get('classificacao')!=classe:
        raise ValueError('Classificação incompatível com as medidas')
    return d

class Coletor(BaseHTTPRequestHandler):
    def responder(self, status, body):
        payload=json.dumps(body,ensure_ascii=False).encode()
        self.send_response(status); self.send_header('Content-Type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(payload))); self.end_headers(); self.wfile.write(payload)

    def do_POST(self):
        if self.path!='/dados': return self.responder(404,{'erro':'rota desconhecida'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 1<=n<=8192: return self.responder(413,{'erro':'tamanho inválido'})
            self.connection.settimeout(3)
            d=validar(json.loads(self.rfile.read(n)))
        except (ValueError,UnicodeError,TimeoutError):
            return self.responder(422,{'erro':'leitura incoerente'})
        cols=('equipamento','operacao',*MEDIDAS,*BOOL,'classificacao')
        novo=not self.server.destino.exists() or self.server.destino.stat().st_size==0
        with self.server.destino.open('a',newline='',encoding='utf-8') as f:
            out=csv.writer(f)
            if novo: out.writerow(('timestamp_brasilia','origem',*cols))
            out.writerow((datetime.now(ZoneInfo('America/Sao_Paulo')).isoformat(),self.server.origem,*(d[k] for k in cols)))
        return self.responder(201,{'gravado':True,'completa':d['leituraCompleta'],'origem':self.server.origem})

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--host',default='127.0.0.1'); p.add_argument('--port',type=int,default=5000)
    p.add_argument('--destino',type=Path,default=Path('telemetria-bancada.csv'))
    p.add_argument('--origem',choices=('simulacao','placa-bancada'),default='simulacao')
    a=p.parse_args()
    with HTTPServer((a.host,a.port),Coletor) as srv:
        srv.destino=a.destino; srv.origem=a.origem
        print(f'Coletor {a.origem} em {a.host}:{a.port}/dados',flush=True); srv.serve_forever()
