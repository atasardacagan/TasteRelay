// Each ordering has its own print. Draw at a common design size for the
// sleeve, the list preview and the full-resolution PNG. No external assets.
const inks = [
  ['#c2b5ff','#ffe4ba','#ff6739','#4426b7','#161521','#fff1cc','#8170fb'],
  ['#fe9b82','#ffe1aa','#fff6d6','#b93355','#301932','#ffa85a','#eb5345'],
  ['#8fd8c9','#e9edbb','#ff7441','#087773','#0c2634','#f9e990','#25a9a0'],
  ['#483ebc','#e786ac','#ffbb6a','#36225f','#121229','#ffc5b3','#7a60ec']
];

function signature(text) {
  let seed = 37;
  for (const c of text) seed = Math.imul(seed,31) + c.codePointAt(0) >>> 0;
  return seed;
}

function drawCover(canvas, songs=[], edition=0, title='',reverse=false) {
  const c = canvas.getContext('2d',{alpha:false,willReadFrequently:true});
  const id = songs.length ? signature(songs.map(songId).join('|')) : 11908;
  let state = id || 37;
  const random = () => (state = Math.imul(1664525,state)+1013904223 >>> 0)/4294967296;
  const ink = inks[edition];
  const scale = canvas.width/1000;
  c.setTransform(scale,0,0,scale,0,0);
  const sky = c.createLinearGradient(200,0,560,740);
  sky.addColorStop(0,ink[0]);
  sky.addColorStop(.79,ink[1]);
  c.fillStyle = sky;
  c.fillRect(0,0,1000,1000);
  const diskX = songs.length ? 390+random()*315 : 651;
  const diskY = 415+random()*70;
  c.fillStyle = ink[2];
  c.beginPath();
  c.arc(diskX,diskY,213+random()*50,0,2*Math.PI);
  c.fill();
  function star(x,y,r) {
    c.fillStyle = ink[5];
    c.beginPath();
    c.moveTo(x,y-r);
    c.quadraticCurveTo(x+r*.04,y-r*.04,x+r,y);
    c.quadraticCurveTo(x+r*.04,y+r*.04,x,y+r);
    c.quadraticCurveTo(x-r*.04,y+r*.04,x-r,y);
    c.quadraticCurveTo(x-r*.04,y-r*.04,x,y-r);
    c.fill();
  }
  star(215,280,76);
  star(305,195,31);
  star(882,251,27);
  // The crossing ribbons are individual contours with a gently varying width.
  function ridge(base,amp,phase,freq,palette,step,layers,tilt) {
    for (let j=0;j<layers;j++) {
      c.fillStyle = ink[palette[j%palette.length]];
      c.beginPath();
      c.moveTo(-1,1001);
      for (let x=-2;x<=1004;x+=4) {
        const y = base+j*step + amp*Math.sin(x*freq+phase+j*.026)
          + amp*.18*Math.cos(x*.012+j*.04) + tilt*(x-500);
        c.lineTo(x,y);
      }
      c.lineTo(1004,1001);
      c.fill();
    }
  }
  const p = songs.length ? random()*3 : 2.2;
  ridge(455,91,p,.005,[3,6],8,34,.13);
  ridge(595,94,p+2.8,.005,[4,5],7,36,-.23);
  ridge(750,95,p-.6,.005,[2,5],16,13,.11);
  ridge(840,83,p+2.6,.006,[3,6],10,20,-.12);
  ridge(917,54,p+1.1,.005,[4],1,1,-.08);
  const textInk = edition === 3 ? ink[5] : ink[4];
  c.fillStyle = textInk;
  c.font = 'bold 28px Consolas, monospace';
  c.fillText('TR  /  '+String(id%10000).padStart(4,'0'),56,78);
  c.textAlign='right';
  c.fillText(songs.length ? String(songs.length).padStart(2,'0')+'  '+(tr?'PARÇA':'TRACKS') : 'STEREO   ◉',947,78);
  c.textAlign='left';
  c.fillRect(56,101,890,3);
  c.font = '900 87px "Segoe UI",Arial,sans-serif';
  const label = title.trim() || 'TasteRelay';
  let size = 87;
  while (size>24 && c.measureText(label).width>880) c.font = '900 '+(--size)+'px "Segoe UI",Arial,sans-serif';
  c.fillText(label,50,192,880);
  c.fillStyle='#00000016';
  c.fillRect(0,0,12,1000);
  c.fillStyle='#ffffff38';
  c.fillRect(12,0,3,1000);
  if (reverse) printTracklist(c,songs,ink,label,id);
  // A fine two-tone grain gives the print some paper texture.
  const pixels = c.getImageData(0,0,canvas.width,canvas.height);
  for (let i=0;i<pixels.data.length;i+=4) {
    const n = (random()-.5)*31;
    pixels.data[i]+=n;
    pixels.data[i+1]+=n;
    pixels.data[i+2]+=n;
  }
  c.putImageData(pixels,0,0);
}

// The track names are opt-in. Keep their widths bounded even for long names.
function printTracklist(c,songs,ink,title,id) {
  const face = '"Segoe UI",Arial,sans-serif';
  const rows = songs.slice(0,10);
  function fit(text,x,y,width) {
    const letters = Array.from(text);
    if (c.measureText(text).width > width) {
      let min=0, max=letters.length;
      while (max-min>1) {
        const mid=Math.floor((max+min)/2);
        if (c.measureText(letters.slice(0,mid).join('')+'…').width<width) min=mid;
        else max=mid;
      }
      text = letters.slice(0,min).join('')+'…';
    }
    c.fillText(text,x,y,width);
  }
  c.save();
  c.fillStyle = ink[4];
  c.fillRect(0,0,1000,1000);
  c.fillStyle = ink[1];
  c.font = 'bold 26px Consolas, monospace';
  c.fillText('TR  /  '+String(id%10000).padStart(4,'0'),55,75);
  c.textAlign = 'right';
  c.fillText(tr?'B YÜZÜ':'SIDE B',945,75);
  c.textAlign = 'left';
  c.font = '900 85px '+face;
  fit(title,50,182,890);
  c.fillStyle = ink[2];
  c.fillRect(55,217,890,6);
  rows.forEach((song,i)=>{
    const y = 276 + i*64;
    c.fillStyle = ink[2];
    c.font = 'bold 25px Consolas, monospace';
    c.fillText(String(i+1).padStart(2,'0'),55,y);
    c.fillStyle = '#fffbee';
    c.font = 'bold 32px '+face;
    fit(song.name,123,y,425);
    c.textAlign='right';
    c.fillStyle = ink[1];
    c.font = '28px '+face;
    fit(song.artist,945,y,365);
    c.textAlign='left';
    c.fillStyle='#ffffff29';
    c.fillRect(55,y+18,890,1.5);
  });
  c.fillStyle = ink[1];
  c.font = 'bold 27px '+face;
  c.fillText('TasteRelay',55,948);
  for (let i=0;i<85;i++) {
    const n = signature(songId(rows[i%rows.length])+i)%48+8;
    c.fillStyle = i%9===0 ? ink[2] : ink[1];
    c.fillRect(268+i*8,940-n/2,4,n);
  }
  c.restore();
}
