(function () {
  "use strict";

  function createFallbackExperience(rootElement) {
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d");
    rootElement.appendChild(canvas);

    var pointer = { x: 0, y: 0 };
    var target = { x: 0, y: 0 };
    var scroll = 0;
    var t = 0;
    var seed = Math.random() * 1000;

    var stars = Array.from({ length: 220 }, function () {
      return {
        x: Math.random(),
        y: Math.random(),
        z: Math.random() * 0.9 + 0.1,
        size: Math.random() * 2 + 0.5
      };
    });

    function onResize() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function drawArtifact(cx, cy, radius) {
      var hueA = 190 - scroll * 110;
      var hueB = 24 + scroll * 30;
      var glow = 22 + scroll * 18;

      var grad = ctx.createRadialGradient(cx - radius * 0.2, cy - radius * 0.2, radius * 0.12, cx, cy, radius * 1.4);
      grad.addColorStop(0, "hsla(" + hueA + ", 100%, 72%, 0.95)");
      grad.addColorStop(0.55, "hsla(" + hueB + ", 90%, 58%, 0.8)");
      grad.addColorStop(1, "hsla(" + hueA + ", 95%, 45%, 0.1)");

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(t * 0.55 + pointer.x * 0.5);
      ctx.shadowBlur = glow;
      ctx.shadowColor = "rgba(70, 215, 255, 0.65)";

      for (var i = 0; i < 3; i += 1) {
        ctx.beginPath();
        var spin = t * (0.7 + i * 0.15) + i * 1.2;
        var r = radius * (0.9 + i * 0.13);
        for (var a = 0; a <= Math.PI * 2 + 0.03; a += 0.12) {
          var wave = Math.sin(a * (6 + i) + spin + seed) * (radius * 0.08);
          var x = Math.cos(a) * (r + wave) * (1 + pointer.x * 0.05);
          var y = Math.sin(a) * (r + wave) * (1 + pointer.y * 0.08);
          if (a === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = "hsla(" + (hueA + i * 18) + ", 90%, 65%, 0.52)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.restore();
    }

    function drawStars(w, h) {
      stars.forEach(function (s, i) {
        var driftX = (pointer.x * 20 + Math.sin(t * 0.18 + i) * 6) * s.z;
        var driftY = (pointer.y * 18 + Math.cos(t * 0.2 + i) * 5) * s.z;
        var x = s.x * w + driftX;
        var y = s.y * h + driftY + (scroll * 90 * s.z);
        y = ((y % (h + 30)) + (h + 30)) % (h + 30) - 15;

        ctx.beginPath();
        ctx.fillStyle = "rgba(116, 233, 255," + (0.25 + s.z * 0.6) + ")";
        ctx.arc(x, y, s.size * (0.4 + s.z * 0.7), 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function frame() {
      var w = window.innerWidth;
      var h = window.innerHeight;

      target.x += (pointer.x - target.x) * 0.08;
      target.y += (pointer.y - target.y) * 0.08;

      ctx.clearRect(0, 0, w, h);

      var bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, "#071323");
      bg.addColorStop(0.55, "#0a1327");
      bg.addColorStop(1, "#120d21");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      drawStars(w, h);

      var cx = w * 0.56 + target.x * 55;
      var cy = h * (0.44 - scroll * 0.06) - target.y * 36;
      var radius = Math.min(w, h) * (0.12 + scroll * 0.03 + Math.sin(t * 0.7) * 0.004);
      drawArtifact(cx, cy, radius);

      t += 0.016;
      requestAnimationFrame(frame);
    }

    window.addEventListener("resize", onResize);
    onResize();
    frame();

    return {
      updateScroll: function (progress) {
        scroll = Math.max(0, Math.min(1, progress));
      },
      updatePointer: function (x, y) {
        pointer.x = Math.max(-1, Math.min(1, x));
        pointer.y = Math.max(-1, Math.min(1, y));
      },
      randomizeArtifact: function () {
        seed = Math.random() * 9999;
      },
      dispose: function () {
        window.removeEventListener("resize", onResize);
      }
    };
  }

  function createExperience(rootElement) {
    if (window.THREE) {
      var THREE = window.THREE;

      function makeArtifactMaterial() {
        return new THREE.ShaderMaterial({
          uniforms: {
            uTime: { value: 0 },
            uColorA: { value: new THREE.Color("#36b8ff") },
            uColorB: { value: new THREE.Color("#ff8a3c") },
            uGlow: { value: 1.2 }
          },
          vertexShader: "uniform float uTime; varying vec3 vNormal; varying vec3 vPosition; void main(){ vNormal = normalize(normalMatrix * normal); vec3 p = position; float wobble = sin((p.y*5.0)+(uTime*0.9))*0.06; p += normal*wobble; vec4 mv = modelViewMatrix * vec4(p,1.0); vPosition = mv.xyz; gl_Position = projectionMatrix * mv; }",
          fragmentShader: "uniform vec3 uColorA; uniform vec3 uColorB; uniform float uGlow; varying vec3 vNormal; varying vec3 vPosition; void main(){ float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(-vPosition))), 2.2); float stripe = smoothstep(0.2,0.9,sin(vPosition.y*7.0)*0.5+0.5); vec3 base = mix(uColorA, uColorB, stripe); vec3 col = base + fresnel*uGlow; gl_FragColor = vec4(col,0.96);} ",
          transparent: true
        });
      }

      function makeParticles() {
        var count = 1800;
        var positions = new Float32Array(count * 3);
        for (var i = 0; i < count; i += 1) {
          var i3 = i * 3;
          var r = 4 + Math.random() * 15;
          var theta = Math.random() * Math.PI * 2;
          var phi = Math.acos((Math.random() * 2) - 1);
          positions[i3] = r * Math.sin(phi) * Math.cos(theta);
          positions[i3 + 1] = r * Math.cos(phi) * 0.7;
          positions[i3 + 2] = r * Math.sin(phi) * Math.sin(theta);
        }
        var geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
        var material = new THREE.PointsMaterial({ color: "#5ef3ff", size: 0.03, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false });
        return new THREE.Points(geometry, material);
      }

      function makeGeometry(seed) {
        var options = [
          function () { return new THREE.IcosahedronGeometry(1.2, 18); },
          function () { return new THREE.TorusKnotGeometry(0.8, 0.25, 220, 26, 3 + (seed % 3), 4 + (seed % 4)); },
          function () { return new THREE.OctahedronGeometry(1.35, 6); },
          function () { return new THREE.DodecahedronGeometry(1.1, 6); }
        ];
        return options[seed % options.length]();
      }

      var scene = new THREE.Scene();
      scene.fog = new THREE.FogExp2("#05080f", 0.05);

      var camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 120);
      camera.position.set(0, 0.2, 6.6);

      var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      renderer.setSize(window.innerWidth, window.innerHeight);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      rootElement.appendChild(renderer.domElement);

      var rig = new THREE.Group();
      scene.add(rig);

      var artifactMaterial = makeArtifactMaterial();
      var artifact = new THREE.Mesh(makeGeometry(0), artifactMaterial);
      rig.add(artifact);

      var shell = new THREE.Mesh(
        new THREE.IcosahedronGeometry(1.6, 2),
        new THREE.MeshBasicMaterial({ color: "#66e7ff", wireframe: true, transparent: true, opacity: 0.14 })
      );
      rig.add(shell);

      var particles = makeParticles();
      scene.add(particles);

      var ambient = new THREE.AmbientLight("#2f78c5", 0.9);
      var keyLight = new THREE.PointLight("#4afff3", 1.8, 40, 2);
      var rimLight = new THREE.PointLight("#ff7f33", 1.2, 35, 2);
      keyLight.position.set(3.2, 2.8, 4.4);
      rimLight.position.set(-3.8, -1.7, -3.2);
      scene.add(ambient, keyLight, rimLight);

      var pointer = { x: 0, y: 0 };
      var pointerTarget = { x: 0, y: 0 };
      var scrollProgress = 0;
      var artifactSeed = 0;
      var clock = new THREE.Clock();

      function updateScroll(progress) {
        scrollProgress = THREE.MathUtils.clamp(progress, 0, 1);
      }

      function updatePointer(x, y) {
        pointerTarget.x = THREE.MathUtils.clamp(x, -1, 1);
        pointerTarget.y = THREE.MathUtils.clamp(y, -1, 1);
      }

      function randomizeArtifact() {
        artifactSeed += 1;
        var next = makeGeometry(artifactSeed + Math.floor(Math.random() * 100));
        artifact.geometry.dispose();
        artifact.geometry = next;
        shell.scale.setScalar(1);
        shell.scale.multiplyScalar(1.07 + Math.random() * 0.18);
      }

      function onResize() {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      }

      function animate() {
        var tt = clock.getElapsedTime();

        pointer.x = THREE.MathUtils.lerp(pointer.x, pointerTarget.x, 0.06);
        pointer.y = THREE.MathUtils.lerp(pointer.y, pointerTarget.y, 0.06);

        var camZ = THREE.MathUtils.lerp(6.6, 4.1, scrollProgress);
        var camY = THREE.MathUtils.lerp(0.2, 1.3, scrollProgress);
        camera.position.x = pointer.x * 0.45;
        camera.position.y = camY + pointer.y * 0.2;
        camera.position.z = camZ;
        camera.lookAt(pointer.x * 0.25, 0, 0);

        rig.position.x = pointer.x * 0.35;
        rig.position.y = -0.15 + pointer.y * 0.24 + Math.sin(tt * 0.7) * 0.14;
        rig.rotation.y += 0.003 + (scrollProgress * 0.0035);
        rig.rotation.x = pointer.y * 0.25;

        artifact.rotation.z += 0.002;
        artifactMaterial.uniforms.uTime.value = tt;

        var hueShift = THREE.MathUtils.lerp(0.53, 0.07, scrollProgress);
        artifactMaterial.uniforms.uColorA.value.setHSL(hueShift, 0.9, 0.57);
        artifactMaterial.uniforms.uColorB.value.setHSL(hueShift + 0.09, 0.88, 0.6);
        artifactMaterial.uniforms.uGlow.value = 1.1 + scrollProgress * 0.9;

        ambient.color.setHSL(0.58 - scrollProgress * 0.28, 0.55, 0.36);
        keyLight.intensity = 1.8 + Math.sin(tt * 0.8) * 0.25 + scrollProgress * 0.5;
        rimLight.intensity = 1.2 + scrollProgress * 0.8;

        particles.rotation.y += 0.0007;
        particles.rotation.x = Math.sin(tt * 0.2) * 0.05;

        renderer.render(scene, camera);
        requestAnimationFrame(animate);
      }

      window.addEventListener("resize", onResize);
      animate();

      return {
        updateScroll: updateScroll,
        updatePointer: updatePointer,
        randomizeArtifact: randomizeArtifact,
        dispose: function () {
          window.removeEventListener("resize", onResize);
          artifact.geometry.dispose();
          artifactMaterial.dispose();
          shell.geometry.dispose();
          shell.material.dispose();
          particles.geometry.dispose();
          particles.material.dispose();
          renderer.dispose();
          if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      };
    }

    return createFallbackExperience(rootElement);
  }

  window.createExperience = createExperience;
})();
