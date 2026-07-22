// INDRA OS — Landing Page Three.js 3D Light Theme Particle System
// Premium floating particles + geometric wireframes + mouse-reactive parallax

(function () {
    'use strict';

    let scene, camera, renderer;
    let particlesMesh, wireframeGroup;
    let mouseX = 0, mouseY = 0;
    let targetMouseX = 0, targetMouseY = 0;
    let animationId;
    let clock;

    const PARTICLE_COUNT = 600;
    const WIREFRAME_COUNT = 3;

    function init() {
        const container = document.getElementById('hero-3d-canvas');
        if (!container) return;

        clock = new THREE.Clock();

        const width = container.clientWidth;
        const height = container.clientHeight;

        // Scene with light background
        scene = new THREE.Scene();
        scene.background = new THREE.Color(0xfafbff);
        scene.fog = new THREE.FogExp2(0xfafbff, 0.0015);

        // Camera
        camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 2000);
        camera.position.set(0, 0, 100);

        // Renderer
        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;
        container.appendChild(renderer.domElement);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xe8ecff, 0.8);
        scene.add(ambientLight);

        const dirLight = new THREE.DirectionalLight(0x6366f1, 0.6);
        dirLight.position.set(50, 80, 40);
        scene.add(dirLight);

        const dirLight2 = new THREE.DirectionalLight(0x0ea5e9, 0.4);
        dirLight2.position.set(-40, 60, -30);
        scene.add(dirLight2);

        createParticles();
        createWireframes();

        // Event listeners
        window.addEventListener('resize', onResize);
        document.addEventListener('mousemove', onMouseMove);

        animate();
    }

    function createParticles() {
        // Use InstancedMesh for performance
        const geometry = new THREE.SphereGeometry(0.3, 8, 8);

        // Create gradient-like material for particles
        const material = new THREE.MeshPhysicalMaterial({
            color: 0x6366f1,
            roughness: 0.2,
            metalness: 0.1,
            transparent: true,
            opacity: 0.6,
            envMapIntensity: 0.5
        });

        particlesMesh = new THREE.InstancedMesh(geometry, material, PARTICLE_COUNT);

        const dummy = new THREE.Object3D();
        const color = new THREE.Color();

        // Color palette for particles
        const colors = [
            0x6366f1, // indigo
            0x3b82f6, // blue
            0x0ea5e9, // sky
            0x8b5cf6, // purple
            0xa78bfa, // light purple
            0x60a5fa, // light blue
            0xc4b5fd, // very light purple
            0xbae6fd  // very light sky
        ];

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            // Distribute in a large sphere
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            const radius = 40 + Math.random() * 120;

            dummy.position.set(
                radius * Math.sin(phi) * Math.cos(theta),
                radius * Math.sin(phi) * Math.sin(theta),
                radius * Math.cos(phi)
            );

            const scale = 0.3 + Math.random() * 1.2;
            dummy.scale.set(scale, scale, scale);
            dummy.updateMatrix();
            particlesMesh.setMatrixAt(i, dummy.matrix);

            // Assign random color from palette
            color.set(colors[Math.floor(Math.random() * colors.length)]);
            particlesMesh.setColorAt(i, color);
        }

        particlesMesh.instanceMatrix.needsUpdate = true;
        if (particlesMesh.instanceColor) particlesMesh.instanceColor.needsUpdate = true;

        scene.add(particlesMesh);

        // Store initial positions for animation
        particlesMesh.userData.positions = [];
        particlesMesh.userData.speeds = [];
        particlesMesh.userData.phases = [];

        const tempMatrix = new THREE.Matrix4();
        const tempPos = new THREE.Vector3();

        for (let i = 0; i < PARTICLE_COUNT; i++) {
            particlesMesh.getMatrixAt(i, tempMatrix);
            tempPos.setFromMatrixPosition(tempMatrix);

            particlesMesh.userData.positions.push({
                x: tempPos.x,
                y: tempPos.y,
                z: tempPos.z
            });
            particlesMesh.userData.speeds.push(0.2 + Math.random() * 0.6);
            particlesMesh.userData.phases.push(Math.random() * Math.PI * 2);
        }
    }

    function createWireframes() {
        wireframeGroup = new THREE.Group();

        const wireframeMaterial = new THREE.MeshBasicMaterial({
            color: 0x6366f1,
            wireframe: true,
            transparent: true,
            opacity: 0.06
        });

        const wireframeMaterial2 = new THREE.MeshBasicMaterial({
            color: 0x0ea5e9,
            wireframe: true,
            transparent: true,
            opacity: 0.05
        });

        const wireframeMaterial3 = new THREE.MeshBasicMaterial({
            color: 0x8b5cf6,
            wireframe: true,
            transparent: true,
            opacity: 0.04
        });

        // Icosahedron
        const icosaGeo = new THREE.IcosahedronGeometry(25, 1);
        const icosa = new THREE.Mesh(icosaGeo, wireframeMaterial);
        icosa.position.set(30, 15, -40);
        icosa.userData.rotSpeed = { x: 0.002, y: 0.003 };
        wireframeGroup.add(icosa);

        // Torus
        const torusGeo = new THREE.TorusGeometry(18, 5, 8, 24);
        const torus = new THREE.Mesh(torusGeo, wireframeMaterial2);
        torus.position.set(-35, -20, -30);
        torus.userData.rotSpeed = { x: 0.003, y: 0.001 };
        wireframeGroup.add(torus);

        // Dodecahedron
        const dodecaGeo = new THREE.DodecahedronGeometry(15, 0);
        const dodeca = new THREE.Mesh(dodecaGeo, wireframeMaterial3);
        dodeca.position.set(-20, 30, -50);
        dodeca.userData.rotSpeed = { x: 0.001, y: 0.004 };
        wireframeGroup.add(dodeca);

        scene.add(wireframeGroup);
    }

    function onMouseMove(event) {
        targetMouseX = (event.clientX / window.innerWidth - 0.5) * 2;
        targetMouseY = (event.clientY / window.innerHeight - 0.5) * 2;
    }

    function onResize() {
        const container = document.getElementById('hero-3d-canvas');
        if (!container || !renderer) return;

        const width = container.clientWidth;
        const height = container.clientHeight;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    }

    function animate() {
        animationId = requestAnimationFrame(animate);

        const elapsed = clock.getElapsedTime();

        // Smooth mouse follow
        mouseX += (targetMouseX - mouseX) * 0.03;
        mouseY += (targetMouseY - mouseY) * 0.03;

        // Camera parallax from mouse
        camera.position.x = mouseX * 8;
        camera.position.y = -mouseY * 5;
        camera.lookAt(0, 0, 0);

        // Animate particles
        if (particlesMesh) {
            const dummy = new THREE.Object3D();
            const positions = particlesMesh.userData.positions;
            const speeds = particlesMesh.userData.speeds;
            const phases = particlesMesh.userData.phases;

            for (let i = 0; i < PARTICLE_COUNT; i++) {
                const pos = positions[i];
                const speed = speeds[i];
                const phase = phases[i];

                // Gentle orbit + float
                dummy.position.set(
                    pos.x + Math.sin(elapsed * speed * 0.5 + phase) * 3,
                    pos.y + Math.cos(elapsed * speed * 0.3 + phase) * 4,
                    pos.z + Math.sin(elapsed * speed * 0.2 + phase * 2) * 2
                );

                const scale = (0.3 + Math.sin(elapsed * speed + phase) * 0.15);
                dummy.scale.set(
                    Math.abs(scale) + 0.2,
                    Math.abs(scale) + 0.2,
                    Math.abs(scale) + 0.2
                );

                dummy.updateMatrix();
                particlesMesh.setMatrixAt(i, dummy.matrix);
            }
            particlesMesh.instanceMatrix.needsUpdate = true;
        }

        // Rotate wireframes
        if (wireframeGroup) {
            wireframeGroup.children.forEach(function(mesh) {
                mesh.rotation.x += mesh.userData.rotSpeed.x;
                mesh.rotation.y += mesh.userData.rotSpeed.y;
            });

            // Subtle group rotation based on mouse
            wireframeGroup.rotation.y = mouseX * 0.1;
            wireframeGroup.rotation.x = mouseY * 0.05;
        }

        renderer.render(scene, camera);
    }

    // Cleanup on page leave
    function cleanup() {
        if (animationId) cancelAnimationFrame(animationId);
        window.removeEventListener('resize', onResize);
        document.removeEventListener('mousemove', onMouseMove);
        if (renderer) {
            renderer.dispose();
        }
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    window.addEventListener('beforeunload', cleanup);
})();
