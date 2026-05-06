export function initUfoPanel(ufoGroup, lights, glansControls, skinMaterial) {
    function bindRange(inputId, valId, callback) {
        const input = document.getElementById(inputId);
        const val = document.getElementById(valId);
        if (!input) return;

        const saved = localStorage.getItem(`v1_ufo_saved_${inputId}`);
        if (saved !== null) input.value = saved;

        const v = parseFloat(input.value);
        if (val) val.textContent = v.toFixed(2);
        callback(v);

        input.addEventListener("input", () => {
            const v2 = parseFloat(input.value);
            if (val) val.textContent = v2.toFixed(2);
            localStorage.setItem(`v1_ufo_saved_${inputId}`, input.value);
            callback(v2);
        });
    }

    function bindColor(inputId, callback) {
        const input = document.getElementById(inputId);
        if (!input) return;

        const saved = localStorage.getItem(`v1_ufo_saved_${inputId}`);
        if (saved !== null) input.value = saved;
        
        callback(input.value);

        input.addEventListener("input", () => {
            localStorage.setItem(`v1_ufo_saved_${inputId}`, input.value);
            callback(input.value);
        });
    }

    // Scale
    bindRange("ufo-scale", "ufo-scale-val", (v) => { ufoGroup.scale.set(v, v, v); });

    // Position
    bindRange("ufo-pos-x", "ufo-pos-x-val", (v) => { glansControls.glansPosX = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-pos-y", "ufo-pos-y-val", (v) => { glansControls.glansPosY = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-pos-z", "ufo-pos-z-val", (v) => { glansControls.glansPosZ = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    
    // Rotation
    bindRange("ufo-rot-x", "ufo-rot-x-val", (v) => { glansControls.glansRotX = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-rot-y", "ufo-rot-y-val", (v) => { glansControls.glansRotY = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-rot-z", "ufo-rot-z-val", (v) => { glansControls.glansRotZ = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });

    // Glans Shape Basic Controls
    bindRange("ufo-radius", "ufo-radius-val", (v) => { glansControls.radius = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-base-rad", "ufo-base-rad-val", (v) => { glansControls.baseRadius = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-tip-rad", "ufo-tip-rad-val", (v) => { glansControls.tipRadius = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });
    bindRange("ufo-length", "ufo-length-val", (v) => { glansControls.bulletLength = v; window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); });

    bindColor("ufo-color", (c) => { 
        glansControls.color = parseInt(c.replace('#',''), 16); 
        window.dispatchEvent(new CustomEvent("glansUpdate", { detail: glansControls })); 
    });
    
    if (skinMaterial) {
        bindColor("ufo-skin-color", (c) => { skinMaterial.color.set(c); });
    }

    // Lights
    if (lights.genitalAmbientLight) {
        bindColor("ufo-ambient-color", (c) => { lights.genitalAmbientLight.color.set(c); });
        bindRange("ufo-ambient-int", "ufo-ambient-int-val", (v) => { lights.genitalAmbientLight.intensity = v; });
    }
    if (lights.genitalDirectionalLight) {
        bindColor("ufo-dir-color", (c) => { lights.genitalDirectionalLight.color.set(c); });
        bindRange("ufo-dir-int", "ufo-dir-int-val", (v) => { lights.genitalDirectionalLight.intensity = v; });
        bindRange("ufo-dir-x", "ufo-dir-x-val", (v) => { lights.genitalDirectionalLight.position.x = v; });
        bindRange("ufo-dir-y", "ufo-dir-y-val", (v) => { lights.genitalDirectionalLight.position.y = v; });
        bindRange("ufo-dir-z", "ufo-dir-z-val", (v) => { lights.genitalDirectionalLight.position.z = v; });
    }

    const copyBtn = document.getElementById("ufo-copy-btn");
    if (copyBtn) {
        copyBtn.addEventListener("click", () => {
            const config = {
                scale: ufoGroup.scale.x,
                glansControls: Object.keys(glansControls).reduce((acc, key) => {
                    if (typeof glansControls[key] === "number") {
                        if (key === "color") {
                            acc[key] = "#" + glansControls[key].toString(16).padStart(6, '0');
                        } else {
                            acc[key] = parseFloat(glansControls[key].toFixed(3));
                        }
                    } else {
                        acc[key] = glansControls[key];
                    }
                    return acc;
                }, {}),
                skinMaterial: skinMaterial ? {
                    color: "#" + skinMaterial.color.getHexString()
                } : null,
                ambientLight: lights.genitalAmbientLight ? {
                    color: "#" + lights.genitalAmbientLight.color.getHexString(),
                    intensity: lights.genitalAmbientLight.intensity
                } : null,
                directionalLight: lights.genitalDirectionalLight ? {
                    color: "#" + lights.genitalDirectionalLight.color.getHexString(),
                    intensity: lights.genitalDirectionalLight.intensity,
                    position: { 
                        x: lights.genitalDirectionalLight.position.x, 
                        y: lights.genitalDirectionalLight.position.y, 
                        z: lights.genitalDirectionalLight.position.z 
                    }
                } : null
            };
            navigator.clipboard.writeText(JSON.stringify(config, null, 2))
                .then(() => alert("UFO config copied to clipboard!"))
                .catch((err) => console.error("Error copying: ", err));
        });
    }
}
