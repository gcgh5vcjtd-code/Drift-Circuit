
// ============================================
// DRIFT CIRCUIT - COMPLETE GAME ENGINE
// ============================================
// Controls: W/UP accelerate, S/DOWN brake, A/D steer,
// SPACE handbrake, C camera, P pause, ESC menu.

const main = document.querySelector("main");
const homeScreen = main.innerHTML;

let animationId = null;
let keys = {};
let highScore = Number(localStorage.getItem("driftCircuitHighScore")) || 0;
let selectedTrack = 0;

const style = document.createElement("style");
style.textContent = `
.track-picker{margin:25px auto 10px;max-width:850px;text-align:center}
.track-picker h3{color:white;font-size:17px;letter-spacing:3px;margin-bottom:15px}
.track-options{display:flex;justify-content:center;gap:12px;flex-wrap:wrap}
.track-choice{background:#171b24;color:#cbd0da;border:1px solid #39404d;padding:14px 22px;min-width:155px;cursor:pointer;transition:.2s;font-weight:bold}
.track-choice:hover,.track-choice.selected{border-color:#ff6045;color:white;background:#29202a;transform:translateY(-3px)}
.track-choice small{display:block;margin-top:7px;color:#929baa;font-size:10px;font-weight:normal}
.game-screen{position:relative;width:100%}
#gameCanvas{display:block;width:min(100%,1000px);height:auto;margin:0 auto;border:2px solid #424957;background:#294b38}
.game-actions{position:absolute;inset:0;z-index:10;display:flex;flex-direction:column;justify-content:center;align-items:center;background:rgba(5,8,15,.9);text-align:center}
.game-actions button{margin:7px;padding:13px 25px;border:0;background:#ed503c;color:white;font-weight:bold;cursor:pointer}
.game-actions button:hover{background:#ff765e}
.game-top,.game-bottom{max-width:1000px;margin:12px auto}
.game-top{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap}
.game-bottom{display:flex;justify-content:center;gap:18px;flex-wrap:wrap;color:#b9c0ca;font-size:11px}
.power-status{text-align:center;color:#62dfff;font-size:12px;margin:10px;letter-spacing:1px;min-height:16px}
@media(max-width:650px){.game-bottom{gap:8px;font-size:9px}}
`;
document.head.appendChild(style);

// TRACKS
const tracks = [
    {
        name:"CIRCUIT PARK", description:"Wide, flowing corners", background:"#31553b",
        start:{x:250,y:470}, finish:{x:510,y:470},
        path(){
            const p=new Path2D();p.moveTo(250,470);p.lineTo(680,470);
            p.bezierCurveTo(820,470,900,410,900,315);p.lineTo(900,275);
            p.bezierCurveTo(900,180,820,125,700,125);p.lineTo(280,125);
            p.bezierCurveTo(155,125,100,190,100,285);p.lineTo(100,320);
            p.bezierCurveTo(100,415,155,470,250,470);return p;
        },
        pickups:[[470,470],[760,450],[900,365],[900,235],[790,125],[520,125],[260,125],[100,245],[100,365],[210,450],[650,470]],
        obstacles:[[865,335],[760,125],[145,285]]
    },
    {
        name:"DESERT RUN",description:"Long straights and hairpins",background:"#76603c",
        start:{x:210,y:475},finish:{x:490,y:475},
        path(){
            const p=new Path2D();p.moveTo(210,475);p.lineTo(720,475);
            p.bezierCurveTo(850,475,900,420,900,330);p.bezierCurveTo(900,260,850,235,760,235);
            p.lineTo(300,235);p.bezierCurveTo(180,235,120,190,120,120);
            p.bezierCurveTo(120,55,220,55,300,55);p.lineTo(750,55);
            p.bezierCurveTo(900,55,950,130,950,205);return p;
        },
        pickups:[[400,475],[650,475],[850,450],[900,330],[650,235],[400,235],[180,200],[200,55],[480,55],[750,55],[930,160]],
        obstacles:[[810,475],[760,235],[180,55]]
    },
    {
        name:"NIGHT CITY",description:"A tighter urban circuit",background:"#263c49",
        start:{x:180,y:480},finish:{x:455,y:480},
        path(){
            const p=new Path2D();p.moveTo(180,480);p.lineTo(730,480);
            p.bezierCurveTo(850,480,920,420,920,330);p.bezierCurveTo(920,260,850,230,760,230);
            p.lineTo(540,230);p.bezierCurveTo(450,230,430,190,430,130);
            p.bezierCurveTo(430,65,350,65,270,65);p.lineTo(190,65);
            p.bezierCurveTo(90,65,80,150,80,230);p.lineTo(80,340);
            p.bezierCurveTo(80,430,110,480,180,480);return p;
        },
        pickups:[[350,480],[650,480],[850,450],[920,330],[760,230],[540,230],[430,160],[300,65],[150,100],[80,280],[150,450]],
        obstacles:[[850,330],[540,230],[150,100]]
    }
];

function bindStart(){
    const b=document.getElementById("start-button");
    if(b)b.addEventListener("click",startGame);
}

function addTrackPicker(){
    const intro=main.querySelector(".game-intro");
    if(!intro)return;
    const picker=document.createElement("section");
    picker.className="track-picker";
    picker.innerHTML=`<h3>CHOOSE YOUR TRACK</h3><div class="track-options">
    ${tracks.map((t,i)=>`<button class="track-choice ${i===selectedTrack?"selected":""}" data-track="${i}">${t.name}<small>${t.description}</small></button>`).join("")}
    </div>`;
    intro.insertAdjacentElement("afterend",picker);
    picker.querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>{
        selectedTrack=Number(b.dataset.track);
        picker.querySelectorAll("button").forEach(x=>x.classList.remove("selected"));
        b.classList.add("selected");
    }));
}

function showMenu(){
    cancelAnimationFrame(animationId);keys={};document.onkeydown=null;document.onkeyup=null;
    main.innerHTML=homeScreen;
    const hs=document.getElementById("home-high-score");
    if(hs)hs.textContent=String(highScore).padStart(4,"0");
    addTrackPicker();bindStart();
}

addTrackPicker();
bindStart();

function startGame(){
    cancelAnimationFrame(animationId);keys={};
    main.innerHTML=`
    <section class="game-screen">
      <div class="game-top"><h2>DRIFT CIRCUIT</h2><div>SCORE: <strong id="score">0</strong> &nbsp; | &nbsp; LAP: <strong id="lap">0</strong></div></div>
      <div class="power-status" id="power-status">GET READY</div>
      <canvas id="gameCanvas" width="1000" height="620"></canvas>
      <div class="game-bottom"><span>W / ↑ ACCELERATE</span><span>S / ↓ BRAKE</span><span>A / D STEER</span><span>SPACE HANDBRAKE</span><span>C CAMERA</span><span>P PAUSE</span><span>ESC MENU</span></div>
    </section>`;
    runGame();
}

function runGame(){
    const canvas=document.getElementById("gameCanvas"),ctx=canvas.getContext("2d");
    const W=canvas.width,H=canvas.height,TAU=Math.PI*2,track=tracks[selectedTrack],path=track.path();
    const car={x:track.start.x,y:track.start.y,angle:0,vx:0,vy:0,speed:0,health:100,invuln:0};
    const camera={x:car.x,y:car.y,zoom:1};
    let state="intro",stateTimer=0,countdown=3,last=0,score=0,lap=0,lapTime=0,totalTime=0;
    let combo=1,comboTimer=0,cameraMode=0,shake=0,finishCooldown=0;
    const cameraNames=["FOLLOW","WIDE","CLOSE"];
    const effects={boost:0,shield:0,double:0};
    const cones=track.obstacles.map(([x,y])=>({x,y}));
    const particles=[],marks=[],texts=[],powers=[];
    const rand=(a,b)=>a+Math.random()*(b-a);
    const dist=(x1,y1,x2,y2)=>Math.hypot(x1-x2,y1-y2);

    function road(x,y){
        ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.lineWidth=158;
        const hit=ctx.isPointInStroke(path,x,y);ctx.restore();return hit;
    }

    function addText(x,y,text,life=1){texts.push({x,y,text,life,max:life});}

    function particle(x,y,color,size=4,life=.6,speed=80){
        const a=rand(0,TAU);
        particles.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed,color,size,life,max:life});
    }

    function burst(x,y,color,n=12){
        for(let i=0;i<n;i++)particle(x,y,color,rand(2,5),rand(.25,.7),rand(50,190));
    }

    function spawnPowers(){
        const spots=track.pickups.slice().sort(()=>Math.random()-.5);
        spots.forEach(s=>{
            if(powers.length<4 && road(s[0],s[1]) && dist(s[0],s[1],car.x,car.y)>100 &&
               !cones.some(c=>dist(c.x,c.y,s[0],s[1])<90) &&
               !powers.some(p=>dist(p.x,p.y,s[0],s[1])<100)){
                powers.push({x:s[0],y:s[1],type:["boost","shield","double","boost"][powers.length],active:true,respawn:0});
            }
        });
    }

    function drawWorld(){
        const g=ctx.createLinearGradient(0,0,0,H);
        g.addColorStop(0,track.background);
        g.addColorStop(1,"#182725");
        ctx.fillStyle=g;
        ctx.fillRect(0,0,W,H);

        for(let i=0;i<130;i++){
            ctx.fillStyle="rgba(255,255,255,.035)";
            ctx.beginPath();
            ctx.arc((i*137)%W,(i*83)%H,2.5,0,TAU);
            ctx.fill();
        }

        ctx.lineCap="round";
        ctx.lineJoin="round";
        ctx.lineWidth=210;
        ctx.strokeStyle="#d0d2cb";
        ctx.stroke(path);

        ctx.lineWidth=196;
        ctx.setLineDash([32,30]);
        ctx.strokeStyle="#e94d3c";
        ctx.stroke(path);
        ctx.setLineDash([]);

        ctx.lineWidth=174;
        ctx.strokeStyle="#343b46";
        ctx.stroke(path);

        ctx.lineWidth=2;
        ctx.setLineDash([14,18]);
        ctx.strokeStyle="rgba(255,255,255,.4)";
        ctx.stroke(path);
        ctx.setLineDash([]);

        drawFinishLine();
    }

    // Checkerboard finish line crosses the full width of the road.
    function drawFinishLine(){
        ctx.save();
        ctx.translate(track.finish.x,track.finish.y);
        const tile=13,rows=14,cols=2;

        for(let r=0;r<rows;r++){
            for(let c=0;c<cols;c++){
                ctx.fillStyle=(r+c)%2?"#171a20":"#fff";
                ctx.fillRect(-tile+c*tile,-rows*tile/2+r*tile,tile,tile);
            }
        }

        ctx.restore();
        ctx.save();
        ctx.translate(track.finish.x,track.finish.y-105);
        ctx.fillStyle="#fff";
        ctx.font="bold 12px Arial";
        ctx.textAlign="center";
        ctx.fillText("START / FINISH",0,0);
        ctx.restore();
    }

    function drawCones(){
        cones.forEach(c=>{
            ctx.save();
            ctx.translate(c.x,c.y);
            ctx.fillStyle="rgba(0,0,0,.3)";
            ctx.beginPath();
            ctx.ellipse(3,7,10,5,0,0,TAU);
            ctx.fill();
            ctx.fillStyle="#ff7045";
            ctx.beginPath();
            ctx.moveTo(0,-12);
            ctx.lineTo(9,9);
            ctx.lineTo(-9,9);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle="#fff0d0";
            ctx.fillRect(-5,1,10,3);
            ctx.restore();
        });
    }

    function drawPowers(t){
        powers.forEach(p=>{
            if(!p.active)return;
            const pulse=1+Math.sin(t/170)*.12;
            const colors={boost:"#42d9ff",shield:"#69ed9a",double:"#d58aff"};
            const symbols={boost:"⚡",shield:"◆",double:"×2"};

            ctx.save();
            ctx.translate(p.x,p.y);
            ctx.scale(pulse,pulse);
            ctx.shadowColor=colors[p.type];
            ctx.shadowBlur=20;
            ctx.fillStyle="#111923";
            ctx.beginPath();
            ctx.arc(0,0,18,0,TAU);
            ctx.fill();
            ctx.strokeStyle=colors[p.type];
            ctx.lineWidth=3;
            ctx.stroke();
            ctx.shadowBlur=0;
            ctx.fillStyle=colors[p.type];
            ctx.font="bold 17px Arial";
            ctx.textAlign="center";
            ctx.textBaseline="middle";
            ctx.fillText(symbols[p.type],0,1);
            ctx.restore();
        });
    }

    function drawCar(t){
        ctx.save();
        ctx.translate(car.x,car.y);
        ctx.rotate(car.angle);
        ctx.fillStyle="rgba(0,0,0,.4)";
        ctx.beginPath();
        ctx.ellipse(1,5,29,16,0,0,TAU);
        ctx.fill();

        if(effects.shield>t){
            ctx.strokeStyle="#69ed9a";
            ctx.lineWidth=3;
            ctx.shadowColor="#69ed9a";
            ctx.shadowBlur=18;
            ctx.beginPath();
            ctx.ellipse(0,0,35,24,0,0,TAU);
            ctx.stroke();
            ctx.shadowBlur=0;
        }

        if(effects.boost>t){
            ctx.fillStyle="#42d9ff";
            ctx.shadowColor="#42d9ff";
            ctx.shadowBlur=15;
            ctx.beginPath();
            ctx.moveTo(-20,-5);
            ctx.lineTo(-rand(37,49),0);
            ctx.lineTo(-20,5);
            ctx.fill();
            ctx.shadowBlur=0;
        }

        ctx.fillStyle="#101116";
        [[-15,-13],[8,-13],[-15,9],[8,9]].forEach(([x,y])=>ctx.fillRect(x,y,12,8));

        const body=new Path2D();
        body.moveTo(25,0);
        body.lineTo(16,-11);
        body.lineTo(-15,-11);
        body.lineTo(-22,-7);
        body.lineTo(-22,7);
        body.lineTo(-15,11);
        body.lineTo(16,11);
        body.closePath();

        const grad=ctx.createLinearGradient(0,-12,0,12);
        grad.addColorStop(0,"#ff9273");
        grad.addColorStop(.5,"#f04e38");
        grad.addColorStop(1,"#a92727");
        ctx.fillStyle=grad;
        ctx.fill(body);
        ctx.strokeStyle="#771f25";
        ctx.lineWidth=1.5;
        ctx.stroke(body);

        ctx.fillStyle="#152b40";
        ctx.fillRect(-12,-8,17,16);
        ctx.fillStyle="#75b9d0";
        ctx.fillRect(-8,-6,10,12);

        ctx.fillStyle="#fff1b4";
        ctx.shadowColor="#ffe7a0";
        ctx.shadowBlur=9;
        ctx.fillRect(20,-7,4,4);
        ctx.fillRect(20,3,4,4);
        ctx.shadowBlur=0;

        ctx.fillStyle="#ff302b";
        ctx.fillRect(-22,-7,3,4);
        ctx.fillRect(-22,3,3,4);
        ctx.restore();
    }

    function drawEffects(dt){
        particles.forEach(p=>{
            ctx.globalAlpha=Math.max(0,p.life/p.max)*.65;
            ctx.fillStyle=p.color;
            ctx.beginPath();
            ctx.arc(p.x,p.y,p.size,0,TAU);
            ctx.fill();
        });
        ctx.globalAlpha=1;

        marks.forEach(m=>{
            ctx.globalAlpha=m.life*.55;
            ctx.strokeStyle="#101216";
            ctx.lineWidth=4;
            ctx.beginPath();
            ctx.moveTo(m.x1,m.y1);
            ctx.lineTo(m.x2,m.y2);
            ctx.stroke();
        });
        ctx.globalAlpha=1;

        texts.forEach(o=>{
            ctx.globalAlpha=Math.max(0,o.life/o.max);
            ctx.fillStyle="#fff";
            ctx.font="bold 16px Arial";
            ctx.textAlign="center";
            ctx.fillText(o.text,o.x,o.y);
        });
        ctx.globalAlpha=1;
    }

    function updateEffects(dt){
        particles.forEach(p=>{
            p.x+=p.vx*dt;
            p.y+=p.vy*dt;
            p.vx*=Math.pow(.94,dt*60);
            p.vy*=Math.pow(.94,dt*60);
            p.life-=dt;
            p.size+=dt*3;
        });

        for(let i=particles.length-1;i>=0;i--){
            if(particles[i].life<=0)particles.splice(i,1);
        }

        marks.forEach(m=>m.life-=dt);
        while(marks.length&&marks[0].life<=0)marks.shift();

        texts.forEach(o=>{
            o.y-=24*dt;
            o.life-=dt;
        });

        for(let i=texts.length-1;i>=0;i--){
            if(texts[i].life<=0)texts.splice(i,1);
        }
    }

    function updateCar(dt,t){
        const accel=keys.w||keys.arrowup;
        const brake=keys.s||keys.arrowdown;
        const steer=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0);
        const hand=keys[" "];

        let forward=car.vx*Math.cos(car.angle)+car.vy*Math.sin(car.angle);
        if(accel)forward+=590*dt;
        if(brake)forward-=690*dt;

        const boosting=effects.boost>t;
        const max=boosting?720:590;
        forward=Math.max(-140,Math.min(max,forward));

        const speed=Math.hypot(car.vx,car.vy);
        const factor=Math.min(speed/65,1);

        if(speed>7){
            car.angle+=steer*3.25*factor*dt*(forward>=0?1:-1);
        }

        const fx=Math.cos(car.angle);
        const fy=Math.sin(car.angle);
        const lx=-fy;
        const ly=fx;

        let fv=car.vx*fx+car.vy*fy;
        let lv=car.vx*lx+car.vy*ly;

        lv*=Math.exp(-(hand ? 0.48 : 2.5)*dt);
        fv*=Math.exp(-.055*dt);
        fv+=(forward-fv)*Math.min(1,9*dt);

        car.vx=fx*fv+lx*lv;
        car.vy=fy*fv+ly*lv;

        const total=Math.hypot(car.vx,car.vy);
        if(total>max){
            car.vx=car.vx/total*max;
            car.vy=car.vy/total*max;
        }

        car.speed=Math.hypot(car.vx,car.vy);
        car.x+=car.vx*dt;
        car.y+=car.vy*dt;

        let slip=Math.atan2(car.vy,car.vx)-car.angle;
        while(slip>Math.PI)slip-=TAU;
        while(slip< -Math.PI)slip+=TAU;

        const drifting=car.speed>105&&Math.abs(slip)>.15&&(steer!==0||hand);

        if(drifting){
            const mult=effects.double>t?2:1;
            const strength=Math.min(Math.abs(slip)*3,1.8);
            score+=Math.round(car.speed*strength*dt*mult);
            comboTimer=2.5;
            combo=Math.min(10,1+Math.floor(score/1800));

            for(let i=0;i<2;i++){
                particle(car.x-Math.cos(car.angle)*20+rand(-9,9),car.y-Math.sin(car.angle)*20+rand(-9,9),"#d9dce1",rand(5,9),.7,20);
            }

            const rx=car.x-Math.cos(car.angle)*15;
            const ry=car.y-Math.sin(car.angle)*15;

            marks.push({
                x1:rx+Math.cos(car.angle+Math.PI/2)*9,
                y1:ry+Math.sin(car.angle+Math.PI/2)*9,
                x2:rx-Math.cos(car.angle+Math.PI/2)*9,
                y2:ry-Math.sin(car.angle+Math.PI/2)*9,
                life:1
            });

            if(marks.length>700)marks.shift();
        }

        if(comboTimer>0)comboTimer-=dt;
        else combo=1;

        if(car.invuln>0)car.invuln-=dt;
        if(finishCooldown>0)finishCooldown-=dt;

        // Detect crossing the finish line from left to right.
        const lineX=track.finish.x;
        if(car.x>lineX&&car.x-car.vx*dt<=lineX&&Math.abs(car.y-track.finish.y)<75&&car.vx>0&&finishCooldown<=0){
            lap++;
            finishCooldown=4;
            addText(car.x,car.y-45,"CHECKPOINT / LAP "+lap,1.5);
            burst(car.x,car.y,"#ffffff",18);
        }
    }

    function collisions(t){
        if(car.invuln>0)return;

        const off=!road(car.x,car.y);
        const cone=cones.find(c=>dist(car.x,car.y,c.x,c.y)<23);
        if(!off&&!cone)return;

        if(effects.shield>t){
            car.invuln=.6;
            car.vx*=.65;
            car.vy*=.65;
            burst(car.x,car.y,"#69ed9a");
            return;
        }

        car.health-=cone?28:16;
        car.invuln=1.2;
        car.vx*=-.35;
        car.vy*=-.35;
        shake=10;
        burst(car.x,car.y,"#ff9b52",16);
        addText(car.x,car.y-35,"COLLISION!",1);

        if(car.health<=0)finishGame();
    }

    function collect(t){
        powers.forEach(p=>{
            if(!p.active){
                if(t>=p.respawn)p.active=true;
                return;
            }

            if(dist(car.x,car.y,p.x,p.y)<29){
                p.active=false;
                p.respawn=t+9000;
                effects[p.type]=t+7000;

                if(p.type==="boost"){
                    car.vx+=Math.cos(car.angle)*190;
                    car.vy+=Math.sin(car.angle)*190;
                }

                addText(car.x,car.y-35,p.type.toUpperCase()+"!",1);
                burst(p.x,p.y,"#62dfff",18);
            }
        });
    }

    function updateCamera(dt){
        const zoom=[1,.78,1.22][cameraMode];
        const tx=cameraMode===1?500:car.x;
        const ty=cameraMode===1?310:car.y;
        const s=1-Math.pow(.001,dt);

        camera.x+=(tx-camera.x)*s;
        camera.y+=(ty-camera.y)*s;
        camera.zoom+=(zoom-camera.zoom)*s;
        shake*=Math.pow(.04,dt);
    }

    function transform(){
        ctx.translate(W/2+rand(-shake/2,shake/2),H/2+rand(-shake/2,shake/2));
        ctx.scale(camera.zoom,camera.zoom);
        ctx.translate(-camera.x,-camera.y);
    }

    function hud(t){
        ctx.save();

        ctx.fillStyle="rgba(10,13,20,.84)";
        ctx.fillRect(18,18,170,90);
        ctx.fillStyle="#aeb8c7";
        ctx.font="bold 12px Arial";
        ctx.textAlign="left";
        ctx.fillText("SPEED",32,40);
        ctx.fillStyle="#fff";
        ctx.font="bold 34px Arial";
        ctx.fillText(String(Math.round(car.speed*.75)),30,78);
        ctx.fillStyle="#ff6547";
        ctx.font="bold 12px Arial";
        ctx.fillText("KM/H",120,78);

        ctx.fillStyle="rgba(10,13,20,.84)";
        ctx.fillRect(W-195,18,177,82);
        ctx.fillStyle="#aeb8c7";
        ctx.font="bold 12px Arial";
        ctx.fillText("DRIFT MULTIPLIER",W-182,40);
        ctx.fillStyle="#ff795b";
        ctx.font="bold 31px Arial";
        ctx.fillText("x"+combo,W-180,77);

        ctx.fillStyle="rgba(10,13,20,.84)";
        ctx.fillRect(18,H-53,220,34);
        ctx.fillStyle="#fff";
        ctx.font="bold 11px Arial";
        ctx.fillText("CAR CONDITION",29,H-33);
        ctx.fillStyle="#343b46";
        ctx.fillRect(130,H-42,96,10);
        ctx.fillStyle=car.health>50?"#69ed9a":"#ff6045";
        ctx.fillRect(130,H-42,96*car.health/100,10);

        ctx.fillStyle="rgba(10,13,20,.84)";
        ctx.fillRect(W-175,H-53,157,34);
        ctx.fillStyle="#fff";
        ctx.textAlign="center";
        ctx.fillText("TIME "+lapTime.toFixed(1)+"s",W-96,H-32);
        ctx.fillText(cameraNames[cameraMode]+"  |  "+track.name,W/2,35);
        ctx.fillStyle="#fff";
        ctx.fillText("LAP "+lap,W/2,57);

        const active=Object.keys(effects).filter(k=>effects[k]>t).map(k=>k.toUpperCase());
        if(active.length){
            ctx.fillStyle="#62dfff";
            ctx.fillText(active.join("  |  "),W/2,H-25);
        }

        ctx.restore();
    }

    function overlay(title,subtitle){
        ctx.fillStyle="rgba(5,8,15,.58)";
        ctx.fillRect(0,0,W,H);
        ctx.textAlign="center";
        ctx.fillStyle="#fff";
        ctx.font="bold 48px Arial";
        ctx.fillText(title,W/2,H/2-20);
        ctx.fillStyle="#ff6045";
        ctx.font="bold 17px Arial";
        ctx.fillText(subtitle,W/2,H/2+25);
    }

    function render(dt,t){
        ctx.clearRect(0,0,W,H);
        ctx.save();
        transform();
        drawWorld();

        marks.forEach(m=>{
            ctx.strokeStyle="rgba(10,12,15,.4)";
            ctx.lineWidth=4;
            ctx.beginPath();
            ctx.moveTo(m.x1,m.y1);
            ctx.lineTo(m.x2,m.y2);
            ctx.stroke();
        });

        drawCones();
        drawPowers(t);
        drawEffects(dt);
        drawCar(t);
        ctx.restore();

        if(state==="intro")overlay("DRIFT CIRCUIT",track.name);
        if(state==="countdown")overlay(countdown>0?String(Math.ceil(countdown)):"GO!","GET READY");
        if(state==="paused")overlay("PAUSED","PRESS P TO CONTINUE");
        if(state==="running")hud(t);
    }

    function finishGame(){
        if(state==="gameover")return;
        state="gameover";
        highScore=Math.max(highScore,score);
        localStorage.setItem("driftCircuitHighScore",highScore);

        const box=document.createElement("div");
        box.className="game-actions";
        box.innerHTML=`
        <h2 style="color:white">SESSION OVER</h2>
        <p style="color:white">FINAL SCORE: ${score.toLocaleString()}</p>
        <p style="color:#ff6045">BEST SCORE: ${highScore.toLocaleString()}</p>
        <p style="color:white">LAPS / CHECKPOINTS: ${lap}</p>
        <button class="restart">RESTART GAME</button>
        <button class="menu">MAIN MENU</button>`;

        main.querySelector(".game-screen").appendChild(box);
        box.querySelector(".restart").onclick=startGame;
        box.querySelector(".menu").onclick=showMenu;
    }

    function keyDown(e){
        const k=e.key.toLowerCase();
        if(k.startsWith("arrow")||k===" ")e.preventDefault();

        if(k==="p"&&!e.repeat){
            if(state==="running")state="paused";
            else if(state==="paused"){state="running";last=0;}
            keys={};
            return;
        }

        if(k==="c"&&!e.repeat){
            cameraMode=(cameraMode+1)%3;
            addText(car.x,car.y-40,cameraNames[cameraMode],1);
            return;
        }

        if(k==="escape"&&!e.repeat){showMenu();return;}
        keys[k]=true;
    }

    function keyUp(e){keys[e.key.toLowerCase()]=false;}

    function frame(timestamp){
        const dt=last?Math.min((timestamp-last)/1000,.035):0;
        last=timestamp;

        if(state!=="paused"&&state!=="gameover")totalTime+=dt;

        if(state==="intro"){
            stateTimer+=dt;
            if(stateTimer>1.8){state="countdown";countdown=3;}
        }else if(state==="countdown"){
            countdown-=dt;
            if(countdown<=0){state="running";lapTime=0;}
        }else if(state==="running"){
            lapTime+=dt;
            updateCar(dt,timestamp);
            collect(timestamp);
            collisions(timestamp);

            const s=document.getElementById("score");
            const l=document.getElementById("lap");
            if(s)s.textContent=score.toLocaleString();
            if(l)l.textContent=lap;

            const status=document.getElementById("power-status");
            const active=Object.keys(effects).filter(k=>effects[k]>timestamp).map(k=>k.toUpperCase());
            if(status)status.textContent=active.length
                ?"ACTIVE: "+active.join(" • ")
                :"DRIFT, COLLECT POWER-UPS AND AVOID CRASHES";
        }

        updateEffects(dt);
        updateCamera(dt);
        render(dt,timestamp);

        if(state!=="gameover")animationId=requestAnimationFrame(frame);
    }

    spawnPowers();
    document.onkeydown=keyDown;
    document.onkeyup=keyUp;
    window.onblur=()=>{
        keys={};
        if(state==="running")state="paused";
    };

    animationId=requestAnimationFrame(frame);
}
