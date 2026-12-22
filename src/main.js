
import * as THREE from 'three';
import './style.css';

const app = document.querySelector('#app') || document.body;

app.innerHTML = `
  <div id="game">
    <div id="hud">
      <div class="brand">FORZA DISTRICT</div>
      <div id="speed">000 <small>KM/H</small></div>
      <div id="score">DRIFT SCORE: 0</div>
    </div>

    <div id="menu">
      <h1>FORZA DISTRICT</h1>
      <p>YOUR WORLD. YOUR DRIVE.</p>
      <button id="drive">НАЧАТЬ ЗАЕЗД</button>
      <button id="garage">ГАРАЖ</button>
      <button id="settings">НАСТРОЙКИ</button>
      <button id="music">ДОБАВИТЬ МУЗЫКУ</button>
      <input id="musicFile" type="file" accept="audio/*" hidden>
      <div id="settingsPanel" hidden>
        <label>Графика
          <select id="quality">
            <option value="0.7">Низкая</option>
            <option value="1">Средняя</option>
            <option value="1.5">Высокая</option>
          </select>
        </label>
        <label>Время суток
          <select id="time">
            <option value="day">День</option>
            <option value="evening">Вечер</option>
            <option value="night">Ночь</option>
          </select>
        </label>
        <label><input id="blur" type="checkbox"> Размытие в движении</label>
      </div>
      <div id="garagePanel" hidden>
        <p>ЦВЕТ АВТОМОБИЛЯ</p>
        <button data-color="0x151515">ЧЁРНЫЙ</button>
        <button data-color="0xff2020">КРАСНЫЙ</button>
        <button data-color="0xffffff">БЕЛЫЙ</button>
        <button data-color="0x174cff">СИНИЙ</button>
      </div>
    </div>

    <div id="controls">
      <button id="left">◀</button>
      <button id="right">▶</button>
      <button id="gas">ГАЗ</button>
      <button id="brake">ТОРМОЗ</button>
    </div>
  </div>
`;

const game = document.querySelector('#game');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87a9c5);
scene.fog = new THREE.Fog(0x87a9c5, 35, 180);

const camera = new THREE.PerspectiveCamera(
  65,
  window.innerWidth / window.innerHeight,
  0.1,
  500
);

camera.position.set(0, 5, 11);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: 'high-performance'
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
game.prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xffffff, 0x526044, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2);
sun.position.set(-20, 35, 20);
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(300, 300),
  new THREE.MeshStandardMaterial({ color: 0x456b3c })
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.15;
scene.add(ground);

const road = new THREE.Mesh(
  new THREE.PlaneGeometry(13, 300),
  new THREE.MeshStandardMaterial({ color: 0x292d32 })
);
road.rotation.x = -Math.PI / 2;
road.position.y = 0;
scene.add(road);

const lineMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

for (let z = -140; z < 150; z += 12) {
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(0.18, 5),
    lineMaterial
  );
  line.rotation.x = -Math.PI / 2;
  line.position.set(0, 0.03, z);
  scene.add(line);
}

for (let i = 0; i < 65; i++) {
  const side = i % 2 === 0 ? -1 : 1;
  const z = -130 + i * 4;

  const tree = new THREE.Group();

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.25, 2),
    new THREE.MeshStandardMaterial({ color: 0x59402a })
  );
  trunk.position.y = 1;
  tree.add(trunk);

  const leaves = new THREE.Mesh(
    new THREE.ConeGeometry(1.3, 3.2, 7),
    new THREE.MeshStandardMaterial({ color: 0x245b30 })
  );
  leaves.position.y = 3.1;
  tree.add(leaves);

  tree.position.set(side * (10 + Math.random() * 18), 0, z);
  scene.add(tree);
}

const car = new THREE.Group();

const body = new THREE.Mesh(
  new THREE.BoxGeometry(2.1, 0.65, 4.2),
  new THREE.MeshStandardMaterial({
    color: 0x151515,
    metalness: 0.7,
    roughness: 0.25
  })
);
body.position.y = 0.8;
car.add(body);

const cabin = new THREE.Mesh(
  new THREE.BoxGeometry(1.55, 0.7, 1.9),
  new THREE.MeshStandardMaterial({
    color: 0x263846,
    metalness: 0.4,
    roughness: 0.2
  })
);
cabin.position.set(0, 1.4, -0.2);
car.add(cabin);

const wheels = [];

for (const x of [-1.05, 1.05]) {
  for (const z of [-1.35, 1.35]) {
    const wheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.25, 16),
      new THREE.MeshStandardMaterial({ color: 0x101010 })
    );
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(x, 0.43, z);
    car.add(wheel);
    wheels.push(wheel);
  }
}

car.position.set(0, 0, 5);
scene.add(car);

let speed = 0;
let steering = 0;
let score = 0;
let driving = false;
let currentColor = 0x151515;

const keys = {
  left: false,
  right: false,
  gas: false,
  brake: false
};

function bindButton(id, key) {
  const button = document.querySelector('#' + id);

  button.addEventListener('pointerdown', event => {
    event.preventDefault();
    keys[key] = true;
  });

  for (const eventName of ['pointerup', 'pointerleave', 'pointercancel']) {
    button.addEventListener(eventName, () => {
      keys[key] = false;
    });
  }
}

bindButton('left', 'left');
bindButton('right', 'right');
bindButton('gas', 'gas');
bindButton('brake', 'brake');

window.addEventListener('keydown', event => {
  if (event.code === 'ArrowLeft' || event.code === 'KeyA') keys.left = true;
  if (event.code === 'ArrowRight' || event.code === 'KeyD') keys.right = true;
  if (event.code === 'ArrowUp' || event.code === 'KeyW') keys.gas = true;
  if (event.code === 'ArrowDown' || event.code === 'KeyS') keys.brake = true;
});

window.addEventListener('keyup', event => {
  if (event.code === 'ArrowLeft' || event.code === 'KeyA') keys.left = false;
  if (event.code === 'ArrowRight' || event.code === 'KeyD') keys.right = false;
  if (event.code === 'ArrowUp' || event.code === 'KeyW') keys.gas = false;
  if (event.code === 'ArrowDown' || event.code === 'KeyS') keys.brake = false;
});

document.querySelector('#drive').onclick = () => {
  driving = true;
  document.querySelector('#menu').style.display = 'none';
  document.querySelector('#controls').style.display = 'flex';
};

document.querySelector('#settings').onclick = () => {
  const panel = document.querySelector('#settingsPanel');
  panel.hidden = !panel.hidden;
};

document.querySelector('#garage').onclick = () => {
  const panel = document.querySelector('#garagePanel');
  panel.hidden = !panel.hidden;
};

document.querySelectorAll('[data-color]').forEach(button => {
  button.onclick = () => {
    currentColor = Number(button.dataset.color);
    body.material.color.setHex(currentColor);
  };
});

document.querySelector('#quality').onchange = event => {
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio * Number(event.target.value), 2)
  );
};

document.querySelector('#time').onchange = event => {
  const mode = event.target.value;

  const colors = {
    day: [0x87a9c5, 0xffffff],
    evening: [0xe18b60, 0xffa45c],
    night: [0x10172d, 0x526bff]
  };

  scene.background.setHex(colors[mode][0]);
  scene.fog.color.setHex(colors[mode][0]);
  sun.color.setHex(colors[mode][1]);
};

document.querySelector('#music').onclick = () => {
  document.querySelector('#musicFile').click();
};

let audio = null;

document.querySelector('#musicFile').onchange = event => {
  const file = event.target.files[0];
  if (!file) return;

  if (audio) {
    audio.pause();
    URL.revokeObjectURL(audio.src);
  }

  audio = new Audio(URL.createObjectURL(file));
  audio.loop = true;
  audio.play().catch(() => {});
};

document.querySelector('#blur').onchange = event => {
  renderer.domElement.style.filter =
    event.target.checked ? 'blur(0.3px)' : 'none';
};

function animate() {
  requestAnimationFrame(animate);

  if (driving) {
    if (keys.gas) speed += 0.12;
    if (keys.brake) speed -= 0.2;

    speed *= 0.985;
    speed = THREE.MathUtils.clamp(speed, 0, 55);

    if (keys.left) steering += 0.018;
    if (keys.right) steering -= 0.018;

    steering *= 0.94;

    car.position.x += steering * (speed / 25);
    car.position.x = THREE.MathUtils.clamp(car.position.x, -5, 5);

    car.rotation.y = -steering * 2;
    car.rotation.z = steering * 0.5;

    wheels.forEach(wheel => {
      wheel.rotation.x += speed * 0.008;
    });

    if (Math.abs(steering) > 0.08 && speed > 15) {
      score += Math.floor(speed / 10);
    }

    document.querySelector('#speed').innerHTML =
      String(Math.round(speed * 4)).padStart(3, '0') + ' <small>KM/H</small>';

    document.querySelector('#score').textContent =
      'DRIFT SCORE: ' + score;
  }

  camera.position.x += (car.position.x * 0.6 - camera.position.x) * 0.06;
  camera.position.z = car.position.z + 10;
  camera.lookAt(car.position.x, 0.8, car.position.z - 5);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

document.querySelector('#controls').style.display = 'none';
animate();
