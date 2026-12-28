import {initLens} from "./lens.js";
import { PerspectiveCamera, Scene, Vector3 } from "three";
import {
  CSS3DRenderer,
  CSS3DObject,
} from "three/examples/jsm/renderers/CSS3DRenderer.js";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function theme(n) {
  document.body.dataset.theme = n;
  try {
    localStorage.setItem("pit-theme-v4", n);
  } catch {}
}
try {
  theme(localStorage.getItem("pit-theme-v4") || 2);
} catch {}
function menus(which) {
  $("#themes").hidden = which !== "theme";
  $("nav").classList.toggle("open", which === "menu");
  for (const k of ["theme", "menu"])
    $("#" + k).setAttribute("aria-expanded", which === k);
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("#theme,#menu");
  menus(b?.getAttribute("aria-expanded") === "false" ? b.id : null);
});
all("#themes button").forEach((b, i) => (b.onclick = () => theme(i)));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menus(null);
});
const categories = ["Alles", "Concerten", "Portretten", "Club"];
const data = window.portfolio || [];
function src(p, w=900) {
  const base = "assets/images/live-" + pad(p[0]);
  return w > 900 ? base + p[6] : base + "-" + w + ".webp";
}
const pad = (n) => String(n).padStart(2, "0"),
  mod = (x, n) => ((x % n) + n) % n;
function controls(el, i, n, move) {
  el.querySelector(".prev").disabled = el.querySelector(".next").disabled = n < 2;
  el.querySelector(".num").innerHTML =
    pad(i + 1) +
    '<i style="--progress:' +
    (100 * (i + 1)) / n +
    '%"></i>' +
    pad(n);
  el.querySelector(".prev").onclick = () => move(-1);
  el.querySelector(".next").onclick = () => move(1);
}
function swipe(el, move) {
  let x, y;
  el.addEventListener(
    "touchstart",
    (e) => {
      x = e.touches[0].clientX;
      y = e.touches[0].clientY;
    },
    { passive: true },
  );
  el.addEventListener(
    "touchend",
    (e) => {
      let dx = e.changedTouches[0].clientX - x;
      if (
        Math.abs(dx) > 40 &&
        Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - y)
      ) {
        e.preventDefault();
        move(dx < 0 ? 1 : -1);
      }
    },
    { passive: false },
  );
}
const box = $("#viewer");
let list, index;
function open(arr, i) {
  list = arr;
  index = mod(i, arr.length);
  const p = arr[index],
    img = box.querySelector("img");
  img.src = src(p, 1600);
  img.alt = p[2];
  $(".caption").textContent = p[2];
  if (!box.open) box.showModal();
  controls(box, index, list.length, step);
  if (!reduced)
    gsap.fromTo(
      img,
      { opacity: 0.4, scale: 0.98 },
      { opacity: 1, scale: 1, duration: 0.28, overwrite: true },
    );
  new Image().src = src(arr[(index + 1) % arr.length], 1600);
}
function step(n) {
  open(list, index + n);
}
// Perspective camera in CSS pixels. Each photograph is a separate plane.
function stage(el, items, isWall = false) {
  const renderer = new CSS3DRenderer(),
    scene = new Scene(),
    cam = new PerspectiveCamera(40, 1, 1, 5000);
  el.replaceChildren(renderer.domElement);
  let i = 0,
    w,
    h,
    size,
    depth,
    progress = 0,
    px = 0,
    py = 0,
    planes = [];
  function draw() {
    if (!w || !h) return;
    cam.position.set(
      px * size * 0.14,
      py * size * 0.11,
      depth - progress * size * 0.58,
    );
    cam.lookAt(0, 0, 0);
    planes.forEach(({ mesh, k }, j) => {
      const side = Math.sign(k),
        d = Math.abs(k),
        t = mesh.userData.offset || 0;
      mesh.position.set(
        size * (k * (isWall ? 1.12 : 0.64) + t + side * progress * 0.3),
        size * ((isWall ? 0 : d * 0.045) + py * 0.018),
        -size * (isWall ? 0.43 * d * d : 0.52 * d),
      );
      mesh.rotation.set(
        py * 0.055,
        px * 0.09 - k * (isWall ? 0.43 : 0.19),
        isWall ? 0 : -[-0.236, 0.084, 0.257][k + 1] + px * 0.02,
      );
    });
    renderer.render(scene, cam);
  }
  function layout() {
    w = el.clientWidth;
    h = el.clientHeight;
    if (!w || !h) return;
    size = Math.min(h * (isWall ? 0.65 : 0.64), w * (isWall ? 0.52 : 0.405));
    depth = h / (2 * Math.tan(Math.PI / 9));
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
    renderer.setSize(w, h);
    planes.forEach(({ mesh, k }) => {
      const p = items[mod(i + k, items.length)],
        tall = p[4] > p[3];
      Object.assign(mesh.element.style, {
        width: size * (isWall && !tall ? 1.25 : 1) + "px",
        height: size * (isWall ? (tall ? 1.42 : 0.84) : 1.34) + "px",
      });
    });
    draw();
  }
  function paint(dir = 0) {
    planes.forEach(({ mesh }) => {
      gsap.killTweensOf(mesh.userData);
      scene.remove(mesh);
    });
    planes = [];
    const range = isWall ? 2 : 1;
    let title = el.parentElement.querySelector(".stage-title");
    if (!title) {
      title = document.createElement("div");
      title.className = "stage-title";
      title.setAttribute("aria-live","polite");
      el.after(title);
    }
    title.textContent = items[i][2];
    for (let k = -range; k <= range; k++) {
      if (k < -Math.floor((items.length-1)/2) || k > Math.floor(items.length/2))
        continue;
      const j = mod(i + k, items.length),
        p = items[j],
        b = document.createElement("button");
      b.className = "print";
      b.innerHTML =
        '<img draggable="false" alt="' +
        p[2] +
        '" src="' +
        src(p, k ? 480 : 900) +
        '">';
      b.setAttribute("aria-label", (k ? "Toon " : "Vergroot ") + p[2]);
      b.onclick = () => (k ? move(k) : open(items, i));
      b.firstChild.style.objectPosition =
        Math.max(0, Math.min(100,p[5] - k * 15)) + "% 50%";
      const mesh = new CSS3DObject(b);
      scene.add(mesh);
      planes.push({ mesh, k });
      if (!reduced)
        gsap.fromTo(
          mesh.userData,
          { offset: dir ? dir * 0.38 : k * 0.46 },
          { offset: 0, duration: 0.68, ease: "power3.out", onUpdate: draw },
        );
    }
    layout();
    controls(el.parentElement, i, items.length, move);
  }
  function move(n) {
    i = mod(i + n, items.length);
    paint(n);
  }
  swipe(el, move);
  new ResizeObserver(layout).observe(el);
  if (!reduced) {
    const zone = isWall ? el : $(".hero");
    function aim(x, y) {
      gsap.to(cam.userData, {
        x,
        y,
        duration: 0.7,
        overwrite: true,
        onUpdate() {
          px = cam.userData.x;
          py = cam.userData.y;
          draw();
        },
      });
    }
    cam.userData = { x: 0, y: 0 };
    zone.addEventListener("pointermove", (e) => {
      if (e.pointerType === "mouse") {
        const r = zone.getBoundingClientRect();
        aim(
          ((e.clientX - r.left) / r.width) * 2 - 1,
          ((e.clientY - r.top) / r.height) * 2 - 1,
        );
      }
    });
    zone.onpointerleave = () => aim(0, 0);
    if (!isWall)
      ScrollTrigger.create({
        trigger: zone,
        start: "top top",
        end: "bottom top",
        onUpdate: (s) => {
          progress = s.progress;
          draw();
        },
      });
  }
  paint();
  return (arr) => {
    items = arr;
    i = 0;
    paint();
  };
}
if (box) {
  $(".close").onclick = () => box.close();
  box.onclick = (e) => {
    if (e.target === box) box.close();
  };
  box.onkeydown = (e) => {
    if (e.key === "ArrowLeft") step(-1);
    if (e.key === "ArrowRight") step(1);
  };
  swipe(box.querySelector("img"), step);
  initLens($("#lens"), [4,7,1,11,3,6].map(id=>data.find(p=>p[0]===id)));
  const artist = $("#artist"), more = $("#more"), grid = $("#grid");
  const batch = 12;
  let filtered = data, limit = batch, wall, category = 0;
  function render() {
    $("#count").textContent = filtered.length + (filtered.length === 1 ? " foto" : " foto's");
    more.hidden = !$("#wall").hidden || limit >= filtered.length;
    if (!$("#wall").hidden) {
      if (!wall) wall = stage($("#arc"), filtered, true);
      else wall(filtered);
      return;
    }
    grid.replaceChildren();
    appendImages();
  }
  function appendImages() {
    const start = grid.children.length;
    filtered.slice(start, limit).forEach((p, offset) => {
      const i = start + offset;
      const b = document.createElement("button"), img = new Image();
      img.alt = "";
      img.loading = "lazy";
      img.width = p[3];
      if (p[4] > p[3]) b.className = "vertical";
      img.height = p[4];
      img.sizes = "(max-width:600px) 90vw, (max-width:900px) 44vw, 29vw";
      img.srcset = [480, 900, p[3]].map(w => src(p, w) + " " + w + "w").join(",");
      img.src = src(p);
      const caption = document.createElement("span");
      caption.textContent = p[2];
      const num = document.createElement("small");
      num.textContent = pad(i+1);
      caption.append(num);
      b.append(img,caption);
      b.onclick = () => open(filtered, i);
      grid.append(b);
      if(!reduced) gsap.from(b,{opacity:0,y:14,delay:offset*.025,duration:.32});
    });
    more.hidden = limit >= filtered.length;
    more.textContent = "Meer foto's tonen (" + grid.children.length + " van " + filtered.length + ")";
  }
  more.onclick = () => {
    const first = grid.children.length;
    limit += batch;
    appendImages();
    grid.children[first]?.focus({preventScroll:true});
  };
  function filter(reset) {
    const pool = data.filter(p => !category || p[1] === category);
    if(reset) {
      artist.replaceChildren(new Option("Alle artiesten en locaties",""));
      [...new Set(pool.map(p=>p[2]))].sort((a,b)=>a.localeCompare(b,"nl",{ignorePunctuation:true}))
        .forEach(name => artist.add(new Option(name,name)));
    }
    filtered = pool.filter(p=>!artist.value || p[2]===artist.value);
    limit = batch;
    render();
  }
  artist.onchange = () => filter(false);
  categories.forEach((name,i)=>{
    const b = document.createElement("button");
    b.textContent = name;
    b.setAttribute("aria-pressed",!i);
    b.onclick = () => {
      category = i;
      all(".filters button").forEach(a=>a.setAttribute("aria-pressed",a===b));
      filter(true);
    };
    $(".filters").append(b);
  });
  all(".views button").forEach(
    (b, i) =>
      (b.onclick = () => {
        all(".views button").forEach((a) =>
          a.setAttribute("aria-pressed", a === b),
        );
        $("#grid").hidden = !!i;
        $("#wall").hidden = !i;
        render();
      }),
  );
  filter(true);
}
if ($(".portrait") && !reduced) {
  gsap.from(".portrait", {
    clipPath: "inset(0 100% 0 0)",
    duration: 0.85,
    ease: "power3.out",
  });
  gsap.fromTo(
    ".portrait img",
    { scale: 1.04 },
    {
      scale: 1.14,
      scrollTrigger: {
        trigger: ".portrait",
        start: "top center",
        end: "bottom top",
        scrub: true,
      },
    },
  );
}
if ($("form") && $("main canvas:not(.webgl)")) {
  const c = $("form") && $("main canvas:not(.webgl)"),
    ctx = c.getContext("2d"),
    v = new Vector3(),
    cam = new PerspectiveCamera(38, 3, 1, 100);
  cam.position.z = 6;
  cam.updateMatrixWorld();
  let mouse = 0;
  document.onpointermove = (e) => (mouse = e.clientX / innerWidth - 0.5);
  function wave(ms) {
    if (!c.clientWidth || !c.clientHeight) return;
    const w = c.clientWidth,
      h = c.clientHeight,
      t = reduced ? 0 : ms * 0.001;
    if (c.width !== w * 2 || c.height !== h * 2) {
      c.width = w * 2;
      c.height = h * 2;
    }
    ctx.clearRect(0, 0, w * 2, h * 2);
    ctx.strokeStyle = getComputedStyle(document.body).getPropertyValue("--a");
    ctx.globalAlpha = 0.7;
    for (let j = 0; j < 36; j++) {
      ctx.beginPath();
      for (let n = 0; n <= 150; n++) {
        const x = n / 75 - 1,
          z = j / 18 - 1;
        v.set(
          x * 7,
          (1 - x * x) *
            Math.sin(7 * x + t + z * 2 + mouse * 4) *
            (0.95 + 0.62 * Math.cos(4 * x - t)) +
            z * 0.25,
          z,
        ).project(cam);
        ctx.lineTo((1 + v.x) * w, (1 - v.y) * h);
      }
      ctx.stroke();
    }
  }
  if (!reduced) gsap.ticker.add((t) => wave(t * 1000));
  else {
    new ResizeObserver(() => wave(0)).observe(c);
    document.addEventListener("click", () => wave(0));
  }
  const f = $("form"),
    status = $("[role=status]"),
    mail = $("#mail");
  const manual = location.protocol === "file:" || !!window.images;
  const note = manual ? "Maak een e-mail aan en verstuur die zelf in je mailprogramma." : status.textContent;
  if (manual) {
    status.textContent = note;
    f.querySelector("button").firstChild.textContent = "E-mail voorbereiden ";
  }
  f.oninput = () => {
    mail.hidden = true;
    status.textContent = note;
  };
  f.onsubmit = async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(f)),
      button = f.querySelector("button");
    mail.href =
      "mailto:info@jorenvanutterbeeck.be?subject=" +
      encodeURIComponent("Fotografieaanvraag van " + data.name) +
      "&body=" +
      encodeURIComponent(data.message + "\n\n" + data.name + "\n" + data.email);
    if (manual) {
      status.textContent = "Je bericht is voorbereid. Open je mailprogramma en klik daar op verzenden.";
      mail.hidden = false;
      mail.focus();
      return;
    }
    button.disabled = true;
    status.textContent = "Bezig met verzenden…";
    try {

      const r = await fetch("api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(15000),
      });
      if (!r.ok || !(await r.json()).ok) throw Error();
      status.textContent = "Bedankt! Je bericht is verzonden.";
      mail.hidden = true;
      f.reset();
    } catch {
      status.textContent =
        "Verzending niet bevestigd. Open je mailprogramma en verstuur het bericht daar.";
      mail.hidden = false;
    } finally {
      button.disabled = false;
    }
  };
}
