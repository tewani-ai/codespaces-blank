/* Battle Arena - simple HTML5 canvas game
   Controls: Arrow keys to move, Space to shoot, Enter to restart
*/
(function(){
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const W = canvas.width; const H = canvas.height;

  // UI elements
  const healthEl = document.getElementById('health');
  const scoreEl = document.getElementById('score');

  // Game state
  let keys = {};
  let bullets = [];
  let enemies = [];
  let particles = [];
  let lastTime = performance.now();
  let spawnTimer = 0;
  let spawnInterval = 1200; // ms
  let score = 0;
  let running = true;

  const player = {
    x: W/2, y: H/2, r: 16,
    speed: 220, // px/sec
    health: 100,
    lastDir: {x:0,y:-1}, // default facing up
    shootCooldown: 0
  };

  function reset(){
    bullets = []; enemies = []; particles = [];
    player.x = W/2; player.y = H/2; player.health = 100; player.shootCooldown = 0; score = 0;
    spawnTimer = 0; running = true;
    updateUI();
  }

  function updateUI(){
    healthEl.textContent = Math.max(0, Math.floor(player.health));
    scoreEl.textContent = Math.floor(score);
  }

  // Input
  window.addEventListener('keydown', e => {
    if(e.key === ' '){ e.preventDefault(); }
    keys[e.key] = true;
    if(e.key === 'Enter' && !running){ reset(); }
  });
  window.addEventListener('keyup', e => { keys[e.key] = false; });

  function spawnEnemy(){
    // spawn at random edge
    const size = 18 + Math.random()*18;
    let x,y;
    const side = Math.floor(Math.random()*4);
    if(side===0){ x = -size; y = Math.random()*H; }
    else if(side===1){ x = W+size; y = Math.random()*H; }
    else if(side===2){ x = Math.random()*W; y = -size; }
    else { x = Math.random()*W; y = H+size; }
    const speed = 30 + Math.random()*80;
    enemies.push({x,y,r:size,health:1+Math.floor(size/10),speed});
  }

  function shoot(){
    if(player.shootCooldown > 0) return;
    const dir = normalize(player.lastDir.x, player.lastDir.y);
    // if no direction (0,0) default up
    if(dir.x===0 && dir.y===0){ dir.x=0; dir.y=-1; }
    bullets.push({x:player.x + dir.x*(player.r+6), y:player.y + dir.y*(player.r+6), vx:dir.x*520, vy:dir.y*520, r:4});
    player.shootCooldown = 180; // ms
  }

  function normalize(x,y){
    const m = Math.hypot(x,y);
    if(m===0) return {x:0,y:0};
    return {x:x/m, y:y/m};
  }

  function rectCircleCollide(cx,cy,cr,rx,ry,rw,rh){
    // not used
    return false;
  }

  function circleDist(a,b){ return Math.hypot(a.x-b.x, a.y-b.y); }

  function update(dt){
    if(!running) return;
    // player movement
    let dx=0, dy=0;
    if(keys['ArrowLeft']) dx -= 1;
    if(keys['ArrowRight']) dx += 1;
    if(keys['ArrowUp']) dy -= 1;
    if(keys['ArrowDown']) dy += 1;
    if(dx!==0 || dy!==0){
      const n = normalize(dx,dy);
      player.x += n.x * player.speed * dt;
      player.y += n.y * player.speed * dt;
      player.lastDir.x = n.x; player.lastDir.y = n.y;
    }
    // keep player inside
    player.x = Math.max(player.r, Math.min(W - player.r, player.x));
    player.y = Math.max(player.r, Math.min(H - player.r, player.y));

    // shooting
    if(keys[' ']) shoot();
    if(player.shootCooldown > 0) player.shootCooldown -= dt*1000;

    // bullets
    for(let i=bullets.length-1;i>=0;i--){
      const b = bullets[i];
      b.x += b.vx * dt; b.y += b.vy * dt;
      if(b.x < -20 || b.x > W+20 || b.y < -20 || b.y > H+20) bullets.splice(i,1);
    }

    // enemies
    spawnTimer += dt*1000;
    if(spawnTimer > spawnInterval){ spawnTimer = 0; spawnEnemy(); if(spawnInterval>450) spawnInterval *= 0.98; }

    for(let i=enemies.length-1;i>=0;i--){
      const e = enemies[i];
      // move towards player
      const vx = player.x - e.x; const vy = player.y - e.y;
      const n = normalize(vx,vy);
      e.x += n.x * e.speed * dt;
      e.y += n.y * e.speed * dt;

      // collide with player
      const dist = Math.hypot(e.x - player.x, e.y - player.y);
      if(dist < e.r + player.r){
        // damage and remove enemy
        player.health -= 10 + e.r*0.05;
        for(let p=0;p<6;p++) particles.push(makeParticle(player.x, player.y));
        enemies.splice(i,1);
        if(player.health <= 0){ running = false; }
        updateUI();
        continue;
      }

      // bullets vs enemy
      for(let j=bullets.length-1;j>=0;j--){
        const b = bullets[j];
        const d = Math.hypot(b.x - e.x, b.y - e.y);
        if(d < b.r + e.r){
          // hit
          bullets.splice(j,1);
          // enemy takes damage
          e.health -= 1;
          score += 10;
          for(let p=0;p<8;p++) particles.push(makeParticle(e.x, e.y));
          if(e.health <= 0){ enemies.splice(i,1); score += Math.floor(e.r); }
          updateUI();
          break;
        }
      }
    }

    // particles
    for(let i=particles.length-1;i>=0;i--){
      const p = particles[i];
      p.x += p.vx*dt; p.y += p.vy*dt; p.life -= dt*1.0;
      if(p.life <= 0) particles.splice(i,1);
    }
  }

  function makeParticle(x,y){
    const ang = Math.random()*Math.PI*2;
    const sp = 40 + Math.random()*220;
    return {x:x, y:y, vx:Math.cos(ang)*sp, vy:Math.sin(ang)*sp, life:0.6 + Math.random()*0.8, c: `hsl(${Math.random()*50+20},80%,60%)` };
  }

  function draw(){
    // background
    ctx.clearRect(0,0,W,H);
    // faint grid
    ctx.save();
    ctx.globalAlpha = 0.06;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    for(let x=0;x<W;x+=40){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,H); ctx.stroke(); }
    for(let y=0;y<H;y+=40){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(W,y); ctx.stroke(); }
    ctx.restore();

    // player (triangle pointing to lastDir)
    ctx.save();
    ctx.translate(player.x, player.y);
    const dir = normalize(player.lastDir.x, player.lastDir.y);
    const angle = Math.atan2(dir.y, dir.x) + Math.PI/2;
    ctx.rotate(angle);
    // body
    ctx.beginPath();
    ctx.moveTo(0, -player.r);
    ctx.lineTo(player.r*0.7, player.r);
    ctx.lineTo(-player.r*0.7, player.r);
    ctx.closePath();
    ctx.fillStyle = '#6ee7b7'; ctx.fill();
    ctx.restore();

    // bullets
    ctx.fillStyle = '#ffd166';
    for(const b of bullets){ ctx.beginPath(); ctx.arc(b.x,b.y,b.r,0,Math.PI*2); ctx.fill(); }

    // enemies
    for(const e of enemies){
      ctx.beginPath(); ctx.fillStyle = '#ff6b6b'; ctx.arc(e.x,e.y,e.r,0,Math.PI*2); ctx.fill();
      // simple outline
      ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2; ctx.stroke();
    }

    // particles
    for(const p of particles){ ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, p.life/1.2); ctx.fillRect(p.x, p.y, 2, 2); }
    ctx.globalAlpha = 1;

    // hud
    if(!running){
      ctx.fillStyle = 'rgba(2,6,12,0.6)'; ctx.fillRect(W/2 - 240, H/2 - 70, 480, 140);
      ctx.fillStyle = '#fff'; ctx.textAlign='center'; ctx.font = '28px Inter, Arial';
      ctx.fillText('GAME OVER', W/2, H/2 - 6);
      ctx.font = '16px Inter, Arial'; ctx.fillText('Press Enter to restart', W/2, H/2 + 24);
    }
  }

  function loop(now){
    const dt = Math.min(0.04, (now - lastTime)/1000);
    lastTime = now;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  // Start
  updateUI();
  requestAnimationFrame(loop);

})();
