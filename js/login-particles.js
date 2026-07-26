/* Particle Rise — login page background effect
   Inspired by mintidea.dev + CodePen CSS Rising Particles
   Generates white glowing bubbles rising from bottom */

(function () {
  var container = document.getElementById('loginParticles');
  if (!container) return;

  var COUNT = 25;

  for (var i = 0; i < COUNT; i++) {
    var dot = document.createElement('div');
    dot.className = 'lp-dot';

    var left = (i * 4) % 100;
    var size = (i % 4) * 4 + 8;
    var delay = (i * 0.15) % 3;
    var dur = (i * 0.8) % 8 + 6;

    dot.style.left = left + '%';
    dot.style.width = size + 'px';
    dot.style.height = size + 'px';
    dot.style.setProperty('--lp-delay', delay + 's');
    dot.style.setProperty('--lp-dur', dur + 's');

    container.appendChild(dot);
  }
})();
