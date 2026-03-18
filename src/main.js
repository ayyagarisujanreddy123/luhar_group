import './style.css';
import * as THREE from 'three';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ============================================
// LOADER
// ============================================
function initLoader() {
  const loader = document.getElementById('loader');
  window.addEventListener('load', () => {
    setTimeout(() => {
      loader.classList.add('loaded');
      animateHeroEntrance();
    }, 2000);
  });
}

// ============================================
// CUSTOM CURSOR
// ============================================
function initCursor() {
  const dot = document.querySelector('.cursor-dot');
  const outline = document.querySelector('.cursor-outline');
  if (!dot || !outline) return;

  let mouseX = 0, mouseY = 0;
  let outlineX = 0, outlineY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    dot.style.left = mouseX + 'px';
    dot.style.top = mouseY + 'px';
  });

  function animateOutline() {
    outlineX += (mouseX - outlineX) * 0.15;
    outlineY += (mouseY - outlineY) * 0.15;
    outline.style.left = outlineX + 'px';
    outline.style.top = outlineY + 'px';
    requestAnimationFrame(animateOutline);
  }
  animateOutline();

  const hoverElements = document.querySelectorAll('a, button, .service-card, .portfolio-card');
  hoverElements.forEach(el => {
    el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
    el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
  });
}

// ============================================
// NAVIGATION
// ============================================
function initNavigation() {
  const navbar = document.getElementById('navbar');
  const toggle = document.querySelector('.nav-toggle');
  const mobileMenu = document.querySelector('.mobile-menu');
  const mobileLinks = document.querySelectorAll('.mobile-link');
  const navLinks = document.querySelectorAll('.nav-link');

  // Scroll effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });

  // Mobile toggle
  toggle.addEventListener('click', () => {
    toggle.classList.toggle('active');
    mobileMenu.classList.toggle('open');
    document.body.style.overflow = mobileMenu.classList.contains('open') ? 'hidden' : '';
  });

  // Close mobile menu on link click
  mobileLinks.forEach(link => {
    link.addEventListener('click', () => {
      toggle.classList.remove('active');
      mobileMenu.classList.remove('open');
      document.body.style.overflow = '';
    });
  });

  // Smooth scroll for nav links
  [...navLinks, ...mobileLinks].forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = document.querySelector(link.getAttribute('href'));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // Logo scroll to top
  document.querySelector('.nav-logo').addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// ============================================
// HERO 3D BACKGROUND (Three.js)
// ============================================
function initHero3D() {
  const canvas = document.getElementById('hero-canvas');
  if (!canvas) return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 30;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Create particle system
  const particleCount = 2000;
  const positions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const sizes = new Float32Array(particleCount);

  const color1 = new THREE.Color(0x6a603e);
  const color2 = new THREE.Color(0xc8a84e);
  const color3 = new THREE.Color(0xbfb491);

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    positions[i3] = (Math.random() - 0.5) * 80;
    positions[i3 + 1] = (Math.random() - 0.5) * 80;
    positions[i3 + 2] = (Math.random() - 0.5) * 60;

    const colorChoice = Math.random();
    const c = colorChoice < 0.33 ? color1 : colorChoice < 0.66 ? color2 : color3;
    colors[i3] = c.r;
    colors[i3 + 1] = c.g;
    colors[i3 + 2] = c.b;

    sizes[i] = Math.random() * 3 + 0.5;
  }

  const particleGeometry = new THREE.BufferGeometry();
  particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

  // Custom shader material for particles
  const particleMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    },
    vertexShader: `
      attribute float size;
      attribute vec3 color;
      varying vec3 vColor;
      varying float vAlpha;
      uniform float uTime;
      uniform float uPixelRatio;

      void main() {
        vColor = color;
        vec3 pos = position;
        pos.x += sin(uTime * 0.3 + position.y * 0.1) * 2.0;
        pos.y += cos(uTime * 0.2 + position.x * 0.1) * 1.5;
        pos.z += sin(uTime * 0.25 + position.x * 0.05) * 1.0;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = size * uPixelRatio * (80.0 / -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;

        vAlpha = smoothstep(0.0, 10.0, -mvPosition.z) * (1.0 - smoothstep(30.0, 60.0, -mvPosition.z));
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        if (d > 0.5) discard;
        float alpha = smoothstep(0.5, 0.1, d) * vAlpha * 0.7;
        gl_FragColor = vec4(vColor, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });

  const particles = new THREE.Points(particleGeometry, particleMaterial);
  scene.add(particles);

  // Floating geometric shapes
  const shapes = [];
  const shapeGeometries = [
    new THREE.IcosahedronGeometry(1.5, 0),
    new THREE.OctahedronGeometry(1.2, 0),
    new THREE.TetrahedronGeometry(1.3, 0),
    new THREE.TorusGeometry(1, 0.3, 8, 16),
    new THREE.DodecahedronGeometry(1.1, 0),
  ];

  for (let i = 0; i < 8; i++) {
    const geo = shapeGeometries[i % shapeGeometries.length];
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0xc8a84e : 0x6a603e,
      wireframe: true,
      transparent: true,
      opacity: 0.12,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(
      (Math.random() - 0.5) * 50,
      (Math.random() - 0.5) * 40,
      (Math.random() - 0.5) * 30 - 10
    );
    mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
    shapes.push({
      mesh,
      rotSpeed: { x: (Math.random() - 0.5) * 0.01, y: (Math.random() - 0.5) * 0.01, z: (Math.random() - 0.5) * 0.005 },
      floatSpeed: Math.random() * 0.5 + 0.2,
      floatAmp: Math.random() * 2 + 1,
      initY: mesh.position.y,
    });
    scene.add(mesh);
  }

  // Connection lines between nearby particles
  const lineGeometry = new THREE.BufferGeometry();
  const linePositions = new Float32Array(particleCount * 6);
  lineGeometry.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const lineMaterial = new THREE.LineBasicMaterial({
    color: 0xc8a84e,
    transparent: true,
    opacity: 0.04,
  });
  const lines = new THREE.LineSegments(lineGeometry, lineMaterial);
  scene.add(lines);

  // Mouse interaction
  let mouseX = 0, mouseY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth) * 2 - 1;
    mouseY = -(e.clientY / window.innerHeight) * 2 + 1;
  });

  // Animation loop
  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const elapsed = clock.getElapsedTime();

    particleMaterial.uniforms.uTime.value = elapsed;

    // Rotate particle system subtly
    particles.rotation.y = elapsed * 0.02;
    particles.rotation.x = Math.sin(elapsed * 0.1) * 0.05;

    // Mouse influence on camera
    camera.position.x += (mouseX * 3 - camera.position.x) * 0.02;
    camera.position.y += (mouseY * 2 - camera.position.y) * 0.02;
    camera.lookAt(0, 0, 0);

    // Animate shapes
    shapes.forEach(s => {
      s.mesh.rotation.x += s.rotSpeed.x;
      s.mesh.rotation.y += s.rotSpeed.y;
      s.mesh.rotation.z += s.rotSpeed.z;
      s.mesh.position.y = s.initY + Math.sin(elapsed * s.floatSpeed) * s.floatAmp;
    });

    // Update connection lines (connect nearby particles)
    const pos = particleGeometry.attributes.position.array;
    const linePos = lineGeometry.attributes.position.array;
    let lineIndex = 0;
    const maxConnections = 100;
    const connectionDist = 12;

    for (let i = 0; i < Math.min(particleCount, 200) && lineIndex < maxConnections * 6; i++) {
      for (let j = i + 1; j < Math.min(particleCount, 200) && lineIndex < maxConnections * 6; j++) {
        const dx = pos[i * 3] - pos[j * 3];
        const dy = pos[i * 3 + 1] - pos[j * 3 + 1];
        const dz = pos[i * 3 + 2] - pos[j * 3 + 2];
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (dist < connectionDist) {
          linePos[lineIndex++] = pos[i * 3];
          linePos[lineIndex++] = pos[i * 3 + 1];
          linePos[lineIndex++] = pos[i * 3 + 2];
          linePos[lineIndex++] = pos[j * 3];
          linePos[lineIndex++] = pos[j * 3 + 1];
          linePos[lineIndex++] = pos[j * 3 + 2];
        }
      }
    }

    // Clear remaining line positions
    for (let i = lineIndex; i < linePositions.length; i++) {
      linePos[i] = 0;
    }
    lineGeometry.attributes.position.needsUpdate = true;

    renderer.render(scene, camera);
  }
  animate();

  // Resize handler
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    particleMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
  });
}

// ============================================
// ABOUT SECTION 3D CANVAS
// ============================================
function initAbout3D() {
  const canvas = document.getElementById('about-canvas');
  if (!canvas) return;

  const parent = canvas.parentElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, parent.clientWidth / parent.clientHeight, 0.1, 100);
  camera.position.z = 5;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(parent.clientWidth, parent.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Create a rotating torus knot
  const geometry = new THREE.TorusKnotGeometry(1.2, 0.35, 128, 32);
  const material = new THREE.MeshBasicMaterial({
    color: 0xc8a84e,
    wireframe: true,
    transparent: true,
    opacity: 0.15,
  });
  const torusKnot = new THREE.Mesh(geometry, material);
  scene.add(torusKnot);

  // Add ambient particles
  const pCount = 300;
  const pPositions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount * 3; i++) {
    pPositions[i] = (Math.random() - 0.5) * 10;
  }
  const pGeometry = new THREE.BufferGeometry();
  pGeometry.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMaterial = new THREE.PointsMaterial({
    color: 0xbfb491,
    size: 0.03,
    transparent: true,
    opacity: 0.5,
  });
  scene.add(new THREE.Points(pGeometry, pMaterial));

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    torusKnot.rotation.x = t * 0.3;
    torusKnot.rotation.y = t * 0.2;
    torusKnot.position.y = Math.sin(t * 0.5) * 0.3;
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = parent.clientWidth / parent.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(parent.clientWidth, parent.clientHeight);
  });
}

// ============================================
// CTA SECTION 3D CANVAS
// ============================================
function initCTA3D() {
  const canvas = document.getElementById('cta-canvas');
  if (!canvas) return;

  const parent = canvas.parentElement;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, parent.clientWidth / parent.clientHeight, 0.1, 100);
  camera.position.z = 8;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setSize(parent.clientWidth, parent.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  // Floating ring
  const ringGeo = new THREE.TorusGeometry(2.5, 0.05, 16, 100);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xc8a84e, transparent: true, opacity: 0.2 });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  scene.add(ring);

  const ring2Geo = new THREE.TorusGeometry(3.2, 0.03, 16, 100);
  const ring2 = new THREE.Mesh(ring2Geo, ringMat.clone());
  ring2.material.opacity = 0.1;
  ring2.rotation.x = Math.PI * 0.3;
  scene.add(ring2);

  // Particles
  const pCount = 500;
  const pPositions = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount * 3; i++) {
    pPositions[i] = (Math.random() - 0.5) * 15;
  }
  const pGeometry = new THREE.BufferGeometry();
  pGeometry.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
  const pMaterial = new THREE.PointsMaterial({
    color: 0x6a603e,
    size: 0.04,
    transparent: true,
    opacity: 0.4,
  });
  scene.add(new THREE.Points(pGeometry, pMaterial));

  const clock = new THREE.Clock();
  function animate() {
    requestAnimationFrame(animate);
    const t = clock.getElapsedTime();
    ring.rotation.z = t * 0.2;
    ring.rotation.x = Math.sin(t * 0.3) * 0.2;
    ring2.rotation.z = -t * 0.15;
    ring2.rotation.y = t * 0.1;
    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = parent.clientWidth / parent.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(parent.clientWidth, parent.clientHeight);
  });
}

// ============================================
// HERO ENTRANCE ANIMATION (GSAP)
// ============================================
function animateHeroEntrance() {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  tl.to('.hero-badge', { opacity: 1, y: 0, duration: 0.8 })
    .to('.title-line', { opacity: 1, y: 0, duration: 0.8, stagger: 0.15 }, '-=0.4')
    .to('.hero-subtitle', { opacity: 1, y: 0, duration: 0.7 }, '-=0.3')
    .to('.hero-cta', { opacity: 1, y: 0, duration: 0.7 }, '-=0.3')
    .to('.hero-stats', { opacity: 1, y: 0, duration: 0.7 }, '-=0.3');

  // Animate stat numbers
  document.querySelectorAll('.stat-number').forEach(el => {
    const target = parseInt(el.dataset.count);
    gsap.to(el, {
      textContent: target,
      duration: 2,
      delay: 2.5,
      snap: { textContent: 1 },
      ease: 'power2.out',
    });
  });
}

// ============================================
// SCROLL ANIMATIONS (GSAP ScrollTrigger)
// ============================================
function initScrollAnimations() {
  // About section
  gsap.from('#about .section-tag', {
    scrollTrigger: { trigger: '#about', start: 'top 80%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('#about .section-title', {
    scrollTrigger: { trigger: '#about', start: 'top 75%' },
    opacity: 0, y: 30, duration: 0.8, delay: 0.2,
  });
  gsap.from('.about-lead', {
    scrollTrigger: { trigger: '.about-lead', start: 'top 85%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('.about-text', {
    scrollTrigger: { trigger: '.about-text', start: 'top 85%' },
    opacity: 0, y: 20, duration: 0.6, stagger: 0.2,
  });
  gsap.from('.value-item', {
    scrollTrigger: { trigger: '.about-values', start: 'top 85%' },
    opacity: 0, x: -30, duration: 0.6, stagger: 0.15,
  });
  gsap.from('.about-visual', {
    scrollTrigger: { trigger: '.about-visual', start: 'top 85%' },
    opacity: 0, x: 40, duration: 0.8,
  });

  // Services section
  gsap.from('#services .section-tag', {
    scrollTrigger: { trigger: '#services', start: 'top 80%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('#services .section-title', {
    scrollTrigger: { trigger: '#services', start: 'top 75%' },
    opacity: 0, y: 30, duration: 0.8, delay: 0.2,
  });
  gsap.from('#services .section-subtitle', {
    scrollTrigger: { trigger: '#services', start: 'top 70%' },
    opacity: 0, y: 20, duration: 0.7, delay: 0.3,
  });
  gsap.from('.service-card', {
    scrollTrigger: { trigger: '.services-grid', start: 'top 80%' },
    opacity: 0, y: 50, duration: 0.7, stagger: 0.2,
  });

  // Portfolio section
  gsap.from('#portfolio .section-tag', {
    scrollTrigger: { trigger: '#portfolio', start: 'top 80%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('#portfolio .section-title', {
    scrollTrigger: { trigger: '#portfolio', start: 'top 75%' },
    opacity: 0, y: 30, duration: 0.8, delay: 0.2,
  });
  gsap.from('.portfolio-card', {
    scrollTrigger: { trigger: '.portfolio-grid', start: 'top 80%' },
    opacity: 0, y: 40, duration: 0.7, stagger: 0.15,
  });

  // CTA section
  gsap.from('.cta-text h2', {
    scrollTrigger: { trigger: '#cta', start: 'top 80%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('.cta-text p', {
    scrollTrigger: { trigger: '#cta', start: 'top 75%' },
    opacity: 0, y: 20, duration: 0.7, delay: 0.2,
  });
  gsap.from('.cta-text .btn', {
    scrollTrigger: { trigger: '#cta', start: 'top 70%' },
    opacity: 0, y: 20, duration: 0.7, delay: 0.4,
  });

  // Contact section
  gsap.from('#contact .section-tag', {
    scrollTrigger: { trigger: '#contact', start: 'top 80%' },
    opacity: 0, y: 30, duration: 0.8,
  });
  gsap.from('#contact .section-title', {
    scrollTrigger: { trigger: '#contact', start: 'top 75%' },
    opacity: 0, y: 30, duration: 0.8, delay: 0.2,
  });
  gsap.from('.contact-info', {
    scrollTrigger: { trigger: '.contact-grid', start: 'top 80%' },
    opacity: 0, x: -30, duration: 0.8,
  });
  gsap.from('.contact-form-wrapper', {
    scrollTrigger: { trigger: '.contact-grid', start: 'top 80%' },
    opacity: 0, x: 30, duration: 0.8, delay: 0.2,
  });

  // Parallax effect on hero
  gsap.to('#hero-canvas', {
    scrollTrigger: {
      trigger: '#hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
    y: 150,
  });

  // Footer reveal
  gsap.from('.footer-grid > *', {
    scrollTrigger: { trigger: '#footer', start: 'top 90%' },
    opacity: 0, y: 30, duration: 0.6, stagger: 0.1,
  });
}

// ============================================
// MAGNETIC HOVER EFFECT FOR BUTTONS
// ============================================
function initMagneticButtons() {
  const buttons = document.querySelectorAll('.btn-primary, .btn-glass');
  buttons.forEach(btn => {
    btn.addEventListener('mousemove', (e) => {
      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      btn.style.transform = `translate(${x * 0.15}px, ${y * 0.15}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

// ============================================
// SERVICE CARD TILT EFFECT
// ============================================
function initCardTilt() {
  const cards = document.querySelectorAll('.service-card');
  cards.forEach(card => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(1000px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-8px)`;
    });
    card.addEventListener('mouseleave', () => {
      card.style.transform = '';
    });
  });
}

// ============================================
// CONTACT FORM
// ============================================
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    const btn = form.querySelector('button[type="submit"]');
    const originalHTML = btn.innerHTML;
    btn.innerHTML = '<span>Sending...</span>';
    btn.disabled = true;

    // Simulate form submission
    setTimeout(() => {
      btn.innerHTML = '<span>Message Sent!</span>';
      btn.style.background = 'linear-gradient(135deg, #10b981, #059669)';

      setTimeout(() => {
        form.reset();
        btn.innerHTML = originalHTML;
        btn.style.background = '';
        btn.disabled = false;
      }, 2000);
    }, 1500);
  });
}

// ============================================
// SMOOTH ANCHOR SCROLL
// ============================================
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', (e) => {
      const target = document.querySelector(anchor.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ============================================
// INITIALIZE EVERYTHING
// ============================================
document.addEventListener('DOMContentLoaded', () => {
  initLoader();
  initCursor();
  initNavigation();
  initHero3D();
  initAbout3D();
  initCTA3D();
  initScrollAnimations();
  initMagneticButtons();
  initCardTilt();
  initContactForm();
  initSmoothScroll();
});
