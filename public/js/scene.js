import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

let scene,
	secondScene,
	camera,
	renderer,
	controls,
	ambientLight,
	directionalLight,
	genitalAmbientLight,
	genitalDirectionalLight,
	fixedLight,
	ground,
	gridHelper;

function setupScene() {
	// ==============================
	// MAIN SCENE (untuk model karakter utama & environment)
	// ==============================
	scene = new THREE.Scene();
	const marsColor = new THREE.Color(0x8c3b1a);
	scene.background = marsColor;
	scene.fog = new THREE.FogExp2(marsColor, 0.04);
	
	// ==============================
	// SECOND SCENE (untuk genital/objek dinamis)
	// ==============================
	secondScene = new THREE.Scene();
	secondScene.background = null; // Transparan agar bisa ditumpuk

	camera = new THREE.PerspectiveCamera(
		75,
		window.innerWidth / window.innerHeight,
		0.1,
		1000,
	);
	camera.position.set(0, 2, 7); // Set initial position

	renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });

	renderer.setSize(window.innerWidth, window.innerHeight);
	renderer.shadowMap.enabled = true; // Enable shadows
	renderer.shadowMap.type = THREE.PCFSoftShadowMap;
	renderer.setClearColor(0x8c3b1a, 1); // Solid Mars background
	renderer.domElement.id = "scene-canvas";
	renderer.domElement.style.position = "fixed";
	renderer.domElement.style.top = "0";
	renderer.domElement.style.left = "0";
	renderer.domElement.style.zIndex = "1";
	document.body.appendChild(renderer.domElement);

	controls = new OrbitControls(camera, renderer.domElement);
	controls.target.set(0, 1.5, 0); // Set initial look-at target
	controls.enableDamping = true;
	controls.dampingFactor = 0.25;
	controls.minDistance = 0.5;
	controls.maxDistance = 50;

	// Swap Mouse Button Controls: Left Click = Pan (Move), Right Click = Rotate
	controls.mouseButtons = {
		LEFT: THREE.MOUSE.PAN,
		MIDDLE: THREE.MOUSE.DOLLY,
		RIGHT: THREE.MOUSE.ROTATE,
	};

	// --- Lights for MAIN SCENE ---
	ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
	scene.add(ambientLight);

	directionalLight = new THREE.DirectionalLight(0xffffff, 2.07);
	directionalLight.position.set(5, 10, 7.5);
	directionalLight.castShadow = false;
	camera.add(directionalLight); // Relative to camera

	fixedLight = new THREE.AmbientLight(0xffffff, 0.5);
	scene.add(fixedLight);
	
	scene.add(camera);

	// --- Lights for SECOND SCENE ---
	genitalAmbientLight = new THREE.AmbientLight(0xffffff, 0.8);
	secondScene.add(genitalAmbientLight);

	genitalDirectionalLight = new THREE.DirectionalLight(0xffffff, 1.2);
	genitalDirectionalLight.position.set(-5, 5, 5);
	secondScene.add(genitalDirectionalLight); // Tambahkan langsung ke secondScene atau camera

	// --- Mars Desert Ground (MAIN SCENE) ---
	const groundGeometry = new THREE.PlaneGeometry(300, 300, 64, 64);
	
	// Add slight procedural bumps (lightweight dunes)
	const positions = groundGeometry.attributes.position;
	for (let i = 0; i < positions.count; i++) {
		const x = positions.getX(i);
		const y = positions.getY(i);
		// Simple noise-like dunes
		const z = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 1.5 + Math.sin(x * 0.05) * 3;
		positions.setZ(i, z);
	}
	groundGeometry.computeVertexNormals();

	const groundMaterial = new THREE.MeshStandardMaterial({
		color: 0x9c4a22,
		roughness: 1.0,
		metalness: 0.0,
		flatShading: true, // Stylized low-poly, highly performant
	});
	ground = new THREE.Mesh(groundGeometry, groundMaterial);
	ground.rotation.x = -Math.PI / 2;
	ground.position.y = -3.5; // Slightly below model origin
	ground.receiveShadow = true;
	scene.add(ground);

	gridHelper = new THREE.GridHelper(20, 50);
	gridHelper.visible = false;
	scene.add(gridHelper);

	return {
		scene,
		secondScene,
		camera,
		renderer,
		controls,
		ambientLight,
		directionalLight,
		genitalAmbientLight,
		genitalDirectionalLight,
		fixedLight,
		ground,
		gridHelper,
		groundMaterial,
	};
}

export { setupScene };
