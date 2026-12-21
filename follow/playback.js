(() => {
  const K = globalThis.Kasumi;
  const pad = (n) => String(n).padStart(2, '0');
  const stamp = (t) =>
    [Math.floor(t / 3600) % 24, Math.floor(t / 60) % 60, Math.floor(t) % 60].map(pad).join(':');
  function parseTime(input) {
    if (input == null || input === '') return null;
    if (/^\d+(\.\d+)?$/.test(input)) return Number(input);
    if (!/^(?:[01]?\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(input)) return null;
    const [h, m, s = 0] = input.split(':').map(Number);
    return h * 3600 + m * 60 + s;
  }
  function onDay(p, input) {
    const t = parseTime(input);
    if (!Number.isFinite(t)) return p.start;
    if (t < 86400 && t < p.start && p.end >= 86400) {
      const next = t + 86400;
      if (next <= p.end) return next;
      // Outside the overnight shift, choose the nearer end of the gap.
      return next - p.end < p.start - t ? p.end : p.start;
    }
    return K.clamp(t, p.start, p.end);
  }
  class Playback {
    constructor(person, at) {
      this.rate = '1';
      this.playing = false;
      this.choose(person, at);
    }
    choose(p, at) {
      this.person = p;
      this.seek(onDay(p, at));
    }
    get section() {
      return K.indexAt(this.person.chapters, this.time, 'at');
    }
    get index() {
      return K.indexAt(this.person.log, this.time);
    }
    get ended() {
      return this.time >= this.person.end;
    }
    get fraction() {
      return this.tour / this.person.duration;
    }
    seek(time) {
      this.time = K.clamp(time, this.person.start, this.person.end);
      this.tour = K.tourAt(this.person, this.time);
      this.stage = this.tour;
      if (this.ended) this.playing = false;
    }
    scrub(fraction) {
      this.seek(K.timeAt(this.person, this.person.duration * K.clamp(fraction)));
    }
    skip(step, chapter = false) {
      const p = this.person,
        list = chapter ? p.chapters : p.log;
      const index = (chapter ? this.section : this.index) + step;
      this.seek(
        index >= list.length ? p.end : index < 0 ? p.start : chapter ? list[index].at : list[index].start,
      );
    }
    toggle() {
      if (this.ended) this.seek(this.person.start);
      this.playing = !this.playing;
    }
    advance(seconds) {
      if (!this.playing || seconds <= 0) return;
      if (this.rate === 'real' || this.rate.endsWith('s')) {
        const factor = this.rate === 'real' ? 1 : parseInt(this.rate, 10);
        this.time = Math.min(this.person.end, this.time + factor * seconds);
        this.tour = K.tourAt(this.person, this.time);
        this.stage += seconds;
      } else {
        const step = Number(this.rate) * seconds;
        this.tour = Math.min(this.person.duration, this.tour + step);
        this.time = K.timeAt(this.person, this.tour);
        this.stage += step;
      }
      if (this.ended) this.playing = false;
    }
  }
  Object.assign(K, { Playback, stamp, onDay });
})();
