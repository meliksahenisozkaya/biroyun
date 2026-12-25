// Tahta ile telefon arasında köprü. Görüntü geçmez; yalnızca iskelet noktaları aktarılır, hiçbir şey saklanmaz.
import { DurableObject } from 'cloudflare:workers';

export default {
  async fetch(istek, env) {
    const u = new URL(istek.url);
    if (u.pathname === '/ws') {
      const oda = u.searchParams.get('oda') || '', rol = u.searchParams.get('rol');
      if (istek.headers.get('Upgrade') !== 'websocket') return new Response('websocket gerekli', { status: 426 });
      if (istek.headers.get('Origin') !== u.origin) return new Response('izin yok', { status: 403 });
      if (!/^\d{6}$/.test(oda) || (rol !== 'tahta' && rol !== 'telefon')) return new Response('geçersiz oda', { status: 400 });
      return env.ODA.get(env.ODA.idFromName(oda)).fetch(istek);
    }
    return env.ASSETS.fetch(istek);
  }
};

export class Oda extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  acik(rol) { return this.ctx.getWebSockets(rol).filter(w => w.readyState === 1); }
  kapat(ws, kod, neden) { try { ws.close(kod, neden); } catch (e) {} }
  async fetch(istek) {
    const u = new URL(istek.url), rol = u.searchParams.get('rol'), kimlik = (u.searchParams.get('kimlik') || '').slice(0, 40);
    const [istemci, sunucu] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(sunucu, [rol]);
    sunucu.serializeAttachment({ kimlik });
    // Odada bir tahta ve bir telefon olur. Aynı cihaz yeniden bağlanırsa eskisinin yerine geçer.
    for (const eski of this.acik(rol)) {
      if (eski === sunucu) continue;
      if (eski.deserializeAttachment()?.kimlik === kimlik) this.kapat(eski, 4000, 'yenilendi');
      else { this.kapat(sunucu, 4009, 'dolu'); return new Response(null, { status: 101, webSocket: istemci }); }
    }
    if (rol === 'telefon' && !this.acik('tahta').length) { this.kapat(sunucu, 4004, 'oda yok'); return new Response(null, { status: 101, webSocket: istemci }); }
    if (rol === 'telefon') this.yolla('tahta', '{"tur":"telefon","acik":true}');
    else if (this.acik('telefon').length) sunucu.send('{"tur":"telefon","acik":true}');
    return new Response(null, { status: 101, webSocket: istemci });
  }
  yolla(rol, veri) { for (const w of this.acik(rol)) { try { w.send(veri); } catch (e) {} } }
  webSocketMessage(ws, veri) {
    if ((veri.byteLength ?? veri.length) > 2048) return;
    const rol = this.ctx.getTags(ws)[0];
    if (rol === 'telefon' ? typeof veri !== 'string' : typeof veri === 'string') this.yolla(rol === 'telefon' ? 'tahta' : 'telefon', veri);
  }
  webSocketClose(ws, kod) {
    const rol = this.ctx.getTags(ws)[0];
    if (kod !== 4000 && kod !== 4009 && kod !== 4004 && !this.acik(rol).some(w => w !== ws)) {
      if (rol === 'telefon') this.yolla('tahta', '{"tur":"telefon","acik":false}');
      else this.yolla('telefon', '{"tur":"tahta","acik":false}');
    }
    this.kapat(ws, 1000, '');
  }
  webSocketError(ws) { this.webSocketClose(ws, 1006); }
}
