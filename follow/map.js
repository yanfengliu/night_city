// Map of the selected resident's actual route, including the part already walked.
(() => {
  const K = globalThis.Kasumi;
  function routeMap(canvas, hero) {
    const { person: p } = hero;
    const ctx = canvas.getContext('2d');
    const W = canvas.width,
      H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    const route =
      p.id === 'Ren' ? [-224, 76, -96, 160] : p.id === 'Mei' ? [-121, 66, -44, 115] : [-121, 88, -99, 114];
    const [west, south, east, north] = route;
    const sx = W / (east - west),
      sy = H / (north - south);
    const X = (x) => (x - west) * sx,
      Y = (y) => H - (y - south) * sy;
    const area = (x, y, r, b, c) => {
      ctx.fillStyle = c;
      ctx.fillRect(X(x), Y(b), (r - x) * sx, (b - y) * sy);
    };
    area(-275, 32, 124, 224, '#18282d');
    for (let x = -230; x < 0; x += 13)
      for (let y = 40; y < 190; y += 11) area(x, y, x + 12.4, y + 10.32, '#203336');
    area(-234, 36, -214, 246, '#16565d');
    area(-213.8, 54, -208, 170, '#365057');
    area(-207.9, 81.6, -47, 86.38, '#365057');
    area(-116.55, 86.38, -103.6, 109.175, '#365057');
    area(-114.82, 99.826, -104.13, 108.98, '#5c5142');
    area(-62.93, 74.03, -50.11, 81.821, '#5c5142');
    area(-208, 138, -201.5, 149.9, '#5c5142');
    area(-107.65, 95.79, -104.56, 99.65, '#714842');
    area(-116.633, 87.938, -112.48, 99.728, '#2d5054');
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const past of [false, true]) {
      ctx.strokeStyle = past ? '#8becd4' : '#b6c7c8';
      ctx.lineWidth = past ? 4.2 : 2.67;
      ctx.beginPath();
      for (const [i, a] of p.log.entries()) {
        if (past && hero.i < i) break;
        if (!a.length) continue;
        ctx.moveTo(X(a.path[0][0]), Y(a.path[0][1]));
        for (const [n, [x, y]] of a.path.entries()) {
          if (past && hero.i === i && a.d[n] > hero.d) {
            ctx.lineTo(X(hero.x), Y(hero.y));
            break;
          }
          ctx.lineTo(X(x), Y(y));
        }
      }
      ctx.stroke();
    }
    ctx.font = '600 23px "Segoe UI",sans-serif';
    function label(text, x, y, anchor = 'left') {
      ctx.textAlign = anchor;
      ctx.lineWidth = 5.25;
      ctx.strokeStyle = '#1d2d30';
      ctx.strokeText(text, X(x), Y(y));
      ctx.fillStyle = '#ddede6';
      ctx.fillText(text, X(x), Y(y));
    }
    if (p.id === 'Ren') {
      label('ONPA', -199, 145.1);
      label('Shio Canal', -202, 119);
      label('West Passage', -165, 90, 'center');
      label('Nami House', -105.702, 114, 'right');
    } else if (p.id === 'Nao') {
      label('Nami House', -110, 110.69, 'center');
      label('KOME', -103.749, 97.63);
      label('Laundry', -116.839, 93.161, 'right');
    } else {
      label('Nami House', -118.926, 110.597);
      label('Tide Books', -56.18, 70.196, 'center');
      label('West Passage', -82, 89.067, 'center');
    }
    const dot = (r, c) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(X(hero.x), Y(hero.y), r, 0, K.tau);
      ctx.fill();
    };
    dot(19, '#facb7844');
    dot(11, '#142f33');
    dot(8, '#ffd08d');
  }
  K.routeMap = routeMap;
})();
