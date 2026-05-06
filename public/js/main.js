import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { setupScene } from "./scene.js";
import {
	genital,
	updateArbre,
	updateGlansShape,
	forceUpdateMaterials,
	skinMaterial
} from "./dynamicPart.js";
import { initAlienPanel } from "./alienPanel.js";
import { initUfoPanel } from "./ufoPanel.js";
import { MatrixRain } from "./matrixRain.js";
import { startDataUpdates, TOKEN_ADDRESS } from "./data.js";


// --- Nintendo Wii UI Logic ---
function updateClock() {
	const clockEl = document.getElementById("taskbar-clock");
	if (clockEl) {
		const now = new Date();
		let hours = now.getHours();
		let minutes = now.getMinutes();
		const ampm = hours >= 12 ? "PM" : "AM";
		hours = hours % 12;
		hours = hours ? hours : 12;
		minutes = minutes < 10 ? "0" + minutes : minutes;
		clockEl.textContent = `${hours}:${minutes} ${ampm}`;
	}
}
setInterval(updateClock, 1000);
updateClock();

window.toggleWindow = (id) => {
	const win = document.getElementById(id);
	if (win) win.classList.toggle("hidden");
};

// --- Global Variables ---
let loadedModel;
let mixer;
const clock = new THREE.Clock();
const settings = {
	autoRotate: false,
	autoZoom: true,
};
let attachedBone = null;
const genitalContainer = new THREE.Group();
genitalContainer.scale.set(5.13, 5.13, 5.13);

// --- Scene Initialization ---
const {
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
} = setupScene();

// Set initial camera position after setup
camera.position.set(0, 2, 7);
controls.target.set(0, 1.5, 0);

// Default glans controls since we removed lil-gui
window.glansControls = {
	radius: 1.55,
	widthSegments: 21,
	heightSegments: 8,
	phiStart: 1.21,
	phiLength: 6.283,
	thetaStart: 2.04,
	thetaLength: 3.142,
	noiseAmplitude: 0.056,
	color: 0x403026,
	roughness: 0.18,
	metalness: 0,
	bulletShape: true,
	baseRadius: 0.29,
	tipRadius: 0.07,
	bulletLength: 0.5,
	taperCurve: 2.3,
	bluntness: 0,
	constantLength: 0.66,
	tipRoundness: 1,
	pillShape: true,
	pillTaper: 0.53,
	pillAsymmetry: 0,
	overallRoundness: 0,
	cornerSmoothing: 1,
	edgeRadius: 0,
	glansPosX: 0,
	glansPosY: 0,
	glansPosZ: 0,
	glansRotX: 1.59,
	glansRotY: 0,
	glansRotZ: 0,
};

// --- Model Loading ---
const loader = new GLTFLoader();
const dracoLoader = new DRACOLoader();
dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
loader.setDRACOLoader(dracoLoader);

// Create a group to hold the model and genital
loadedModel = new THREE.Group();

// Apply the default settings from the control panel image
loadedModel.scale.set(5.13, 5.13, 5.13);
loadedModel.position.set(0, -1.18, 0);
loadedModel.rotation.set(0, 88.84, 0.01);

scene.add(loadedModel);
secondScene.add(genitalContainer);
genitalContainer.add(genital);
genital.visible = false; // Sembunyikan saat preloader/animasi intro awal

// Define UI elements to hide initially
const uiElements = [
    document.querySelector('.desktop-icons'),
    document.querySelector('.xp-taskbar'),
    document.getElementById('size-info-window'),
    document.getElementById('token-info-window'),
    document.getElementById('info-panel')
];
uiElements.forEach(el => { if (el) el.style.display = 'none'; });

// Load Intro Model First
loader.load(
	"/new3d/Meshy_AI_biped/Meshy_AI_biped_Animation_BeHit_FlyUp_withSkin.glb",
	function (gltfIntro) {
		const introObj = gltfIntro.scene;
		
		// Kecilkan model 30% saat jatuh (0.7 dari ukuran asli)
		introObj.scale.set(0.7, 0.7, 0.7);
		
		introObj.traverse(function (child) {
			if (child.isMesh) {
				child.castShadow = true;
				child.receiveShadow = true;
			}
		});
		loadedModel.add(introObj);

		if (gltfIntro.animations && gltfIntro.animations.length > 0) {
			mixer = new THREE.AnimationMixer(introObj);
			const action = mixer.clipAction(gltfIntro.animations[0]);
			action.setLoop(THREE.LoopOnce, 1);
			action.clampWhenFinished = true; // Akan menahan di frame terakhir
			action.play();

			mixer.addEventListener('finished', function() {
				// Tahan di frame terakhir selama 2 detik sebelum pindah
				setTimeout(() => {
					transitionToMain(introObj);
				}, 2000);
			});
		} else {
			setTimeout(() => transitionToMain(introObj), 2000);
		}
	},
	undefined,
	function (error) {
		console.error("Error loading intro model:", error);
	}
);

function transitionToMain(introObj) {
	loadedModel.remove(introObj);
	
	loader.load(
		"/new3d/Meshy_AI_biped/Meshy_AI_biped_Animation_Idle_3_withSkin.glb",
		function (gltfMain) {
			const mainObj = gltfMain.scene;
			let targetBone = null;
			
			mainObj.traverse(function (child) {
				if (child.isMesh) {
					child.castShadow = true;
					child.receiveShadow = true;
				}
				// Cari struktur tulang (skeleton bone) untuk tempat menempel
				if (child.isBone) {
					const name = child.name.toLowerCase();
					// Prioritaskan tulang pinggul (hips) atau panggul (pelvis)
					if ((name.includes('hips') || name.includes('pelvis') || name.includes('spine')) && !targetBone) {
						targetBone = child;
					}
				}
			});
			loadedModel.add(mainObj);

			if (gltfMain.animations && gltfMain.animations.length > 0) {
				mixer = new THREE.AnimationMixer(mainObj);
				const action = mixer.clipAction(gltfMain.animations[0]);
				action.play();
			}

			// Use constraint tracking instead of hierarchy to avoid bone scale issues
			if (targetBone) {
				console.log("Berhasil melacak tulang:", targetBone.name);
				attachedBone = targetBone;
			} else {
				console.log("Tulang pinggul tidak ditemukan!");
				attachedBone = null;
			}
			
			// Tampilkan kontol setelah transisi ke karakter utama
			genital.visible = true;

			// Restore UI
			uiElements.forEach(el => { if (el) el.style.display = ''; });

			// Initialize Dual Sidebar Panels
			initAlienPanel(loadedModel, { ambientLight, directionalLight }, settings);
			initUfoPanel(genitalContainer, { genitalAmbientLight, genitalDirectionalLight }, window.glansControls, skinMaterial);

			// Force update glans with brown color and refresh all materials
			setTimeout(() => {
				updateGlansShape(window.glansControls);
				forceUpdateMaterials();
			}, 100);
		},
		undefined,
		function (error) {
			console.error("Error loading main model:", error);
		}
	);
}

// --- Global Functions ---
window.toggleWindow = (id) => {
	const win = document.getElementById(id);
	if (win) win.classList.toggle("hidden");
};

// Use window property to avoid "already declared" error during HMR/re-loads
window.updateClock = () => {
	const clockEl = document.getElementById("taskbar-clock");
	if (!clockEl) return;

	const now = new Date();
	let hours = now.getHours();
	let minutes = now.getMinutes();
	const ampm = hours >= 12 ? "PM" : "AM";
	hours = hours % 12;
	hours = hours ? hours : 12;
	minutes = minutes < 10 ? "0" + minutes : minutes;
	clockEl.textContent = hours + ":" + minutes + " " + ampm;
};

if (!window.clockInterval) {
	window.clockInterval = setInterval(() => window.updateClock(), 1000);
	window.updateClock();
}

// --- Event Listeners ---
// --- Global Event Delegation (survives React re-renders) ---
document.addEventListener("click", (e) => {
	const target = e.target;

	// Handle Rotation Toggle
	const rotBtn = target.closest("#rotation-toggle");
	if (rotBtn) {
		console.log("[DEBUG] Rotation toggle clicked");
		settings.autoRotate = !settings.autoRotate;

		const cb = document.getElementById("alien-auto-rotate");
		if (cb) cb.checked = settings.autoRotate;

		rotBtn.textContent = settings.autoRotate
			? "Disable rotation"
			: "Enable rotation";
		return;
	}



	// Handle CA Copy
	if (target.closest("#ca-display")) {
		const ca =
			document.getElementById("ca-box-address")?.textContent ||
			"2ADR43Dcecc7HQPBKPcKKHBN5BjfWvPpFo483bjzpump";
		navigator.clipboard.writeText(ca);

		const caBtn = target.closest("#ca-display");
		const originalHtml = caBtn.innerHTML;
		caBtn.innerHTML = '<i class="fas fa-check"></i> <span>Copied!</span>';
		setTimeout(() => {
			const currentCaBtn = document.getElementById("ca-display");
			if (currentCaBtn) currentCaBtn.innerHTML = originalHtml;
		}, 2000);
	}
});

// Sync initial rotation button text
setTimeout(() => {
	const rotBtn = document.getElementById("rotation-toggle");
	if (rotBtn) {
		rotBtn.textContent = settings.autoRotate
			? "Disable rotation"
			: "Enable rotation";
	}
}, 1000);

// Listen for glans shape updates
window.addEventListener("glansUpdate", (event) => {
	console.log("Glans update event received:", event.detail);
	updateGlansShape(event.detail);
});

window.addEventListener("resize", () => {
	camera.aspect = window.innerWidth / window.innerHeight;
	camera.updateProjectionMatrix();
	renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- Create Grass Land ---


// --- Animation Loop ---
function animate() {
	requestAnimationFrame(animate);

	// Update grass wind animation
	const elapsedTime = Date.now() * 0.001;
	const delta = clock.getDelta();

	if (mixer) {
		mixer.update(delta);
	}

	if (settings.autoRotate && loadedModel) {
		loadedModel.rotation.y += 0.005;
	}

	// Sync genital position and rotation to the bone without inheriting its tiny scale
	if (attachedBone) {
		const bonePos = new THREE.Vector3();
		attachedBone.getWorldPosition(bonePos);
		genitalContainer.position.copy(bonePos);

		const boneQuat = new THREE.Quaternion();
		attachedBone.getWorldQuaternion(boneQuat);
		genitalContainer.quaternion.copy(boneQuat);
	}

	// Pulsating effect for the glans
	if (genital) {
		const glans = genital.getObjectByName("penis_tip");
		if (glans) {
			const time = Date.now() * 0.005; // Speed of the pulsation
			const pulse = Math.sin(time) * 0.05 + 1; // Pulsates between 0.95 and 1.05
			glans.scale.set(pulse, pulse, pulse);
		}
	}

	controls.update();

	// Dynamic camera zoom-out logic
	if (loadedModel && settings.autoZoom) {
		const tipObject = genital.getObjectByName("penis_tip");

		if (tipObject) {
			const tipPosition = new THREE.Vector3();
			tipObject.getWorldPosition(tipPosition);

			const orbitTarget = controls.target;
			const distanceOfTipFromTarget = tipPosition.distanceTo(orbitTarget);

			// Correctly calculate the distance required to keep the tip in the camera's view frustum
			const fovInRadians = camera.fov * (Math.PI / 180);
			const requiredDistance =
				distanceOfTipFromTarget / Math.tan(fovInRadians / 2);

			const desiredCameraDistance = requiredDistance * 1.2; // Add a 20% buffer
			const currentCameraDistance = camera.position.distanceTo(orbitTarget);

			if (currentCameraDistance < desiredCameraDistance) {
				// Smoothly zoom out by interpolating to the new distance
				const newDistance =
					currentCameraDistance +
					(desiredCameraDistance - currentCameraDistance) * 0.05;
				const offset = new THREE.Vector3().subVectors(
					camera.position,
					orbitTarget,
				);
				offset.setLength(newDistance);
				camera.position.copy(orbitTarget).add(offset);
			}
		}
	}

	// === MULTI-PASS RENDERING ===
	
	// Pass 1: Render main scene
	renderer.autoClear = true;
	renderer.render(scene, camera);
	
	// Pass 2: Render second scene (genital)
	renderer.autoClear = false;
	renderer.render(secondScene, camera);
	
	// Reset autoClear
	renderer.autoClear = true;
}

// ===== START EVERYTHING =====
startDataUpdates((scale) => {
	updateArbre(scale, window.glansControls);
});

// Initialize Matrix Rain Effect
const matrixRain = new MatrixRain();
// matrixRain.start(); // Start rain effect automatically disabled

animate();
