(() => {
  const K = globalThis.Kasumi;
  const white = [1, 1, 1];
  function models(add) {
    K.wardrobe(add);
    K.house(add);
    K.liftModels(add);
    K.booksModels?.(add);
    K.wardModels?.(add);
  }
  function frameAt(person, t, options = {}) {
    const hero = K.sample(person, t, true);
    const stage = options.stage ?? K.tourAt(person, hero.t);
    const frame = {
      hero,
      stage,
      objects: [],
      lamps: [],
      feet: [],
      people: [],
      ...K.camera(hero, options),
      put(name, model = K.id, tint = white, actor = 0, owner) {
        this.objects.push({ name, model, tint, actor, owner });
      },
      lamp(x, y, z, r, c) {
        this.lamps.push([x, y, z, r, c]);
      },
      indoors:
        hero.z > 0.1 ||
        (hero.x > -111 && hero.x < -108 && hero.y > 106.244) ||
        (hero.x > -63 && hero.x < -50 && hero.y < 82) ||
        (hero.x > -208 && hero.x < -200 && hero.y > 138) ||
        (hero.x < -112.45 && hero.x > -117 && hero.y > 88 && hero.y < 100)
          ? 1
          : 0,
    };
    const close = (s) => Math.hypot(hero.x - s.x, hero.y - s.y, hero.z - s.z) < 62;
    const present = K.actorsAt(person, hero.t).filter(
      (s) => s.person === person || (close(s) && (s.z <= 1 || Math.abs(s.z - hero.z) <= 1)),
    );
    frame.people = present;
    if (K.ward) K.ward(frame);
    else
      for (const [name] of K.assets)
        if (
          !name.includes('/portrait') &&
          !name.includes('/clothes') &&
          !name.startsWith('Bloom') &&
          !name.startsWith('Streamer')
        )
          frame.put(name);
    K.building(frame);
    K.bookshop?.(frame);
    for (const s of present) {
      frame.feet.push([s.x, s.y, s.z]);
      K.resident(frame, s, stage);
    }
    return frame;
  }
  Object.assign(K, { models, frameAt });
})();
