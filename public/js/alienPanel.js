export function initAlienPanel(model, lights, settings) {
    function bindRange(inputId, valId, callback) {
        const input = document.getElementById(inputId);
        const val = document.getElementById(valId);
        if (!input) return;

        const saved = localStorage.getItem(`v1_alien_saved_${inputId}`);
        if (saved !== null) input.value = saved;

        const v = parseFloat(input.value);
        if (val) val.textContent = v.toFixed(2);
        callback(v);

        input.addEventListener("input", () => {
            const v2 = parseFloat(input.value);
            if (val) val.textContent = v2.toFixed(2);
            localStorage.setItem(`v1_alien_saved_${inputId}`, input.value);
            callback(v2);
        });
    }

    function bindColor(inputId, callback) {
        const input = document.getElementById(inputId);
        if (!input) return;

        const saved = localStorage.getItem(`v1_alien_saved_${inputId}`);
        if (saved !== null) input.value = saved;
        
        callback(input.value);

        input.addEventListener("input", () => {
            localStorage.setItem(`v1_alien_saved_${inputId}`, input.value);
            callback(input.value);
        });
    }

    function bindCheckbox(inputId, callback) {
        const input = document.getElementById(inputId);
        if (!input) return;

        const saved = localStorage.getItem(`v1_alien_saved_${inputId}`);
        if (saved !== null) input.checked = saved === "true";
        
        callback(input.checked);

        input.addEventListener("change", () => {
            localStorage.setItem(`v1_alien_saved_${inputId}`, input.checked);
            callback(input.checked);
        });
    }

    // Model Position, Rotation & Scale
    bindRange("alien-scale", "alien-scale-val", (v) => { model.scale.set(v, v, v); });
    bindRange("alien-pos-x", "alien-pos-x-val", (v) => { model.position.x = v; });
    bindRange("alien-pos-y", "alien-pos-y-val", (v) => { model.position.y = v; });
    bindRange("alien-pos-z", "alien-pos-z-val", (v) => { model.position.z = v; });
    
    bindRange("alien-rot-x", "alien-rot-x-val", (v) => { model.rotation.x = v; });
    bindRange("alien-rot-y", "alien-rot-y-val", (v) => { model.rotation.y = v; });
    bindRange("alien-rot-z", "alien-rot-z-val", (v) => { model.rotation.z = v; });
    
    // Auto Rotate
    bindCheckbox("alien-auto-rotate", (checked) => { settings.autoRotate = checked; });

    // Lights
    if (lights.ambientLight) {
        bindColor("alien-ambient-color", (c) => { lights.ambientLight.color.set(c); });
        bindRange("alien-ambient-int", "alien-ambient-int-val", (v) => { lights.ambientLight.intensity = v; });
    }
    if (lights.directionalLight) {
        bindColor("alien-dir-color", (c) => { lights.directionalLight.color.set(c); });
        bindRange("alien-dir-int", "alien-dir-int-val", (v) => { lights.directionalLight.intensity = v; });
        bindRange("alien-dir-x", "alien-dir-x-val", (v) => { lights.directionalLight.position.x = v; });
        bindRange("alien-dir-y", "alien-dir-y-val", (v) => { lights.directionalLight.position.y = v; });
        bindRange("alien-dir-z", "alien-dir-z-val", (v) => { lights.directionalLight.position.z = v; });
    }

    const copyBtn = document.getElementById("alien-copy-btn");
    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            const config = {
                model: {
                    scale: model.scale.x,
                    position: { x: model.position.x, y: model.position.y, z: model.position.z },
                    rotation: { x: model.rotation.x, y: model.rotation.y, z: model.rotation.z }
                },
                ambientLight: {
                    color: "#" + lights.ambientLight.color.getHexString(),
                    intensity: lights.ambientLight.intensity
                },
                directionalLight: {
                    color: "#" + lights.directionalLight.color.getHexString(),
                    intensity: lights.directionalLight.intensity,
                    position: { 
                        x: lights.directionalLight.position.x, 
                        y: lights.directionalLight.position.y, 
                        z: lights.directionalLight.position.z 
                    }
                }
            };
            navigator.clipboard.writeText(JSON.stringify(config, null, 2))
                .then(() => alert("Alien config copied to clipboard!"))
                .catch((err) => console.error("Error copying: ", err));
        });
    }
}
