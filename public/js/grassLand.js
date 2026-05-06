import * as THREE from "three";

/**
 * Creates a low-poly grass land with cone-shaped grass tufts
 * that sit directly on the ground surface.
 */
export function createGrassLand(scene) {
	const grassGroup = new THREE.Group();
	grassGroup.name = "grassLand";

	// --- Flat Ground ---
	const groundSize = 50;
	const groundGeo = new THREE.CircleGeometry(groundSize / 2, 32);
	const groundMat = new THREE.MeshStandardMaterial({
		color: 0x4a8c3f,
		roughness: 0.95,
		metalness: 0.0,
		flatShading: true,
	});
	const groundMesh = new THREE.Mesh(groundGeo, groundMat);
	groundMesh.rotation.x = -Math.PI / 2;
	groundMesh.position.y = 0;
	groundMesh.layers.mask = 1;
	grassGroup.add(groundMesh);

	// --- Grass Tufts (ConeGeometry - sits on ground) ---
	const turfCount = 800;
	const radius = groundSize / 2 - 2;

	// Shared geometries for performance
	const tallGrassGeo = new THREE.ConeGeometry(0.15, 0.6, 4);
	tallGrassGeo.translate(0, 0.3, 0); // Move origin to bottom so it sits ON ground

	const shortGrassGeo = new THREE.ConeGeometry(0.2, 0.35, 4);
	shortGrassGeo.translate(0, 0.175, 0);

	const tinyGrassGeo = new THREE.ConeGeometry(0.12, 0.25, 3);
	tinyGrassGeo.translate(0, 0.125, 0);

	const grassGeos = [tallGrassGeo, shortGrassGeo, tinyGrassGeo];

	const grassColors = [
		new THREE.Color(0x3a7a2a),
		new THREE.Color(0x4a8d35),
		new THREE.Color(0x5a9d40),
		new THREE.Color(0x3d852d),
		new THREE.Color(0x60a848),
	];

	for (let i = 0; i < turfCount; i++) {
		const angle = Math.random() * Math.PI * 2;
		const dist = Math.sqrt(Math.random()) * radius;
		const x = Math.cos(angle) * dist;
		const z = Math.sin(angle) * dist;

		// Pick random grass type
		const geo = grassGeos[Math.floor(Math.random() * grassGeos.length)];
		const col = grassColors[Math.floor(Math.random() * grassColors.length)].clone();
		col.offsetHSL(0, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.06);

		const mat = new THREE.MeshStandardMaterial({
			color: col,
			roughness: 0.9,
			metalness: 0.0,
			flatShading: true,
		});

		const tuft = new THREE.Mesh(geo, mat);
		tuft.position.set(x, 0, z);  // y=0 = ON the ground
		tuft.rotation.y = Math.random() * Math.PI * 2;

		const s = 0.6 + Math.random() * 0.8;
		tuft.scale.set(s, 0.5 + Math.random() * 1.0, s);

		tuft.layers.mask = 1;
		grassGroup.add(tuft);

		// Add 1-2 extra tufts nearby for clusters
		if (Math.random() > 0.5) {
			const cloneMat = mat.clone();
			cloneMat.color = col.clone().offsetHSL(0, 0, (Math.random() - 0.5) * 0.05);
			const extra = new THREE.Mesh(grassGeos[Math.floor(Math.random() * grassGeos.length)], cloneMat);
			extra.position.set(x + (Math.random() - 0.5) * 0.4, 0, z + (Math.random() - 0.5) * 0.4);
			extra.rotation.y = Math.random() * Math.PI * 2;
			const es = 0.5 + Math.random() * 0.6;
			extra.scale.set(es, 0.4 + Math.random() * 0.7, es);
			extra.layers.mask = 1;
			grassGroup.add(extra);
		}
	}

	// --- Low-Poly Rocks ---
	for (let i = 0; i < 10; i++) {
		const rockGeo = new THREE.DodecahedronGeometry(0.15 + Math.random() * 0.3, 0);
		const rockMat = new THREE.MeshStandardMaterial({
			color: new THREE.Color().setHSL(0.08, 0.12, 0.4 + Math.random() * 0.15),
			roughness: 0.95,
			flatShading: true,
		});
		const rock = new THREE.Mesh(rockGeo, rockMat);
		const a = Math.random() * Math.PI * 2;
		const d = 2 + Math.sqrt(Math.random()) * (radius - 4);
		rock.position.set(Math.cos(a) * d, 0.05, Math.sin(a) * d);
		rock.rotation.set(Math.random() * 0.5, Math.random() * Math.PI, 0);
		rock.scale.y *= 0.4 + Math.random() * 0.3;
		rock.layers.mask = 1;
		grassGroup.add(rock);
	}

	// --- Low-Poly Flowers ---
	const flowerColors = [0xf5d76e, 0xf0a040, 0xe87070, 0xd08be0, 0xfafafa];
	for (let i = 0; i < 25; i++) {
		const fc = flowerColors[Math.floor(Math.random() * flowerColors.length)];
		const flowerGeo = new THREE.OctahedronGeometry(0.05, 0);
		const flowerMat = new THREE.MeshStandardMaterial({
			color: fc,
			roughness: 0.8,
			flatShading: true,
		});
		const flower = new THREE.Mesh(flowerGeo, flowerMat);
		const a = Math.random() * Math.PI * 2;
		const d = Math.sqrt(Math.random()) * (radius - 2);
		flower.position.set(Math.cos(a) * d, 0.2 + Math.random() * 0.15, Math.sin(a) * d);
		flower.scale.setScalar(0.4 + Math.random() * 0.6);
		flower.layers.mask = 1;
		grassGroup.add(flower);
	}

	// Position below model
	grassGroup.position.y = -5.5;
	scene.add(grassGroup);

	return {
		group: grassGroup,
		update(time) {
			// No shader animation needed - simple geometry
		},
	};
}
