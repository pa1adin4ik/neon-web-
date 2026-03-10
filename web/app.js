(function () {
  "use strict";

  document.documentElement.classList.add("js");

  var root = document.getElementById("webgl-root");
  var createExperienceFn = window.createExperience;
  var experience = null;

  if (typeof createExperienceFn === "function") {
    experience = createExperienceFn(root);
  }

  var revealElements = document.querySelectorAll(".reveal");
  var storySteps = document.querySelectorAll(".story-step");
  var counters = document.querySelectorAll(".counter");
  var parallaxPanels = document.querySelectorAll(".parallax-panel");
  var tiltCards = document.querySelectorAll(".tilt-card");
  var shuffleButton = document.getElementById("artifactShuffle");
  var joinForm = document.getElementById("joinForm");
  var joinMessage = document.getElementById("joinMessage");

  var scrollLerp = 0;
  var targetScroll = 0;
  var ticking = false;

  var techData = {
    webgl: {
      title: "WebGL Pipeline",
      text: "GPU-accelerated scene composition with dynamic lighting, particles, and real-time camera transitions.",
      image: "./assets/shot-epsilon.svg"
    },
    ai: {
      title: "AI Systems",
      text: "Adaptive mission director adjusts enemy squads, objective complexity, and event timing based on player behavior.",
      image: "./assets/shot-delta.svg"
    },
    render: {
      title: "Real-Time Rendering",
      text: "Material layering, bloom, and atmospheric passes maintain cinematic quality while preserving interaction speed.",
      image: "./assets/shot-gamma.svg"
    },
    physics: {
      title: "Physics Engine",
      text: "Server-authoritative movement and collision models power consistent competitive gameplay across regions.",
      image: "./assets/shot-zeta.svg"
    }
  };

  function scrollToTarget(id) {
    var target = document.getElementById(id);
    if (!target) return;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  document.querySelectorAll("[data-scroll-target]").forEach(function (button) {
    button.addEventListener("click", function () {
      var id = button.getAttribute("data-scroll-target");
      if (id) scrollToTarget(id);
    });
  });

  revealElements.forEach(function (element) { element.classList.add("is-visible"); });

  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-visible");
          if (entry.target.classList.contains("counter")) {
            animateCounter(entry.target);
          }
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.18 }
    );

    revealElements.forEach(function (element) { observer.observe(element); });
    counters.forEach(function (counter) { observer.observe(counter); });
  } else {
    counters.forEach(function (counter) { animateCounter(counter); });
  }

  function animateCounter(element) {
    var target = Number(element.dataset.target || 0);
    var duration = 1500;
    var start = performance.now();

    function tick(now) {
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      element.textContent = Math.floor(target * eased).toLocaleString();
      if (p < 1) requestAnimationFrame(tick);
    }

    requestAnimationFrame(tick);
  }

  function updateTargetScroll() {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    targetScroll = max > 0 ? window.scrollY / max : 0;
  }

  window.addEventListener("scroll", function () {
    updateTargetScroll();
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(loop);
    }
  });

  window.addEventListener("resize", updateTargetScroll);
  updateTargetScroll();

  function loop() {
    scrollLerp += (targetScroll - scrollLerp) * 0.08;
    if (experience) experience.updateScroll(scrollLerp);

    storySteps.forEach(function (step, index) {
      var active = scrollLerp > index * 0.16 && scrollLerp < (index * 0.16) + 0.22;
      step.style.borderColor = active ? "rgba(75, 255, 227, 0.85)" : "rgba(101, 136, 162, 0.3)";
      step.style.transform = active ? "translateY(-4px) scale(1.01)" : "translateY(0)";
    });

    parallaxPanels.forEach(function (panel) {
      var amount = Number(panel.dataset.parallax || 0.1);
      var rect = panel.getBoundingClientRect();
      var viewportCenter = window.innerHeight * 0.5;
      var panelCenter = rect.top + (rect.height * 0.5);
      var distance = panelCenter - viewportCenter;
      var maxShift = 26 + (amount * 120);
      var shift = -distance * amount * 0.22;
      if (shift > maxShift) shift = maxShift;
      if (shift < -maxShift) shift = -maxShift;
      panel.style.transform = "translate3d(0, " + shift + "px, 0)";
    });

    if (Math.abs(targetScroll - scrollLerp) > 0.0005) {
      requestAnimationFrame(loop);
    } else {
      ticking = false;
    }
  }

  window.addEventListener("pointermove", function (event) {
    var x = (event.clientX / window.innerWidth) * 2 - 1;
    var y = -((event.clientY / window.innerHeight) * 2 - 1);
    if (experience) experience.updatePointer(x, y);

    tiltCards.forEach(function (card) {
      var depth = Number(card.dataset.depth || 0.1);
      var rotateY = x * (8 + depth * 35);
      var rotateX = -y * (6 + depth * 22);
      card.style.transform = "rotateX(" + rotateX + "deg) rotateY(" + rotateY + "deg) translateZ(8px)";
    });
  });

  window.addEventListener("pointerleave", function () {
    if (experience) experience.updatePointer(0, 0);
    tiltCards.forEach(function (card) {
      card.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  });

  if (shuffleButton) {
    shuffleButton.addEventListener("click", function () {
      if (experience) experience.randomizeArtifact();
      shuffleButton.textContent = "Artifact Regenerated";
      window.setTimeout(function () {
        shuffleButton.textContent = "Generate AI Artifact";
      }, 1200);
    });
  }

  document.querySelectorAll(".tech-chip").forEach(function (chip, index) {
    chip.addEventListener("click", function () {
      var key = chip.getAttribute("data-tech");
      if (!key || !techData[key]) return;

      document.querySelectorAll(".tech-chip").forEach(function (el) {
        el.classList.remove("is-active");
      });
      chip.classList.add("is-active");

      var title = document.getElementById("techBriefTitle");
      var text = document.getElementById("techBriefText");
      var image = document.getElementById("techPreviewImage");
      title.textContent = techData[key].title;
      text.textContent = techData[key].text;
      image.src = techData[key].image;
    });

    if (index === 0) chip.classList.add("is-active");
  });

  if (joinForm) {
    joinForm.addEventListener("submit", function (event) {
      event.preventDefault();
      var name = joinForm.name.value.trim();
      var email = joinForm.email.value.trim();
      var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

      if (!name || !emailOk) {
        joinMessage.textContent = "Please enter a valid name and email.";
        return;
      }

      joinMessage.textContent = "Invite requested. Check your inbox for next-wave access details.";
      joinForm.reset();
    });
  }

  window.addEventListener("beforeunload", function () {
    if (experience) experience.dispose();
  });

  requestAnimationFrame(loop);
})();
