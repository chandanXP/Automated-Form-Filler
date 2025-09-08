(async function () {
  // Load JSON data
  const response = await fetch(chrome.runtime.getURL("data.json"));
  const formData = await response.json();

  // --- Helpers ---
  function normalize(text) {
    return (text || "").toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9]/g, "");
  }

  // Fuzzy similarity: count matching characters
  function similarity(a, b) {
    a = normalize(a);
    b = normalize(b);
    let matches = 0;
    for (let char of a) {
      if (b.includes(char)) matches++;
    }
    return matches / Math.max(a.length, b.length);
  }

  // Synonyms for tricky fields
  const synonyms = {
    "SSC Pass Year": ["ssc year of passing", "year of passing ssc"],
    "HSC Pass Year": ["hsc year of passing", "year of passing hsc"],
    "Higher Level Education": ["higher education", "other qualification"],
    "Total Work Experience (in months)": ["total experience", "work exp months", "experience in months"],
    "No Of Companies": ["number of companies", "companies worked", "total companies"]
  };

  function getMatchKey(labelText, keys) {
    let bestKey = null;
    let bestScore = 0;
    const normLabel = normalize(labelText);

    for (const key of keys) {
      const normKey = normalize(key);

      // Check synonyms first
      if (synonyms[key]) {
        for (let syn of synonyms[key]) {
          if (normLabel.includes(normalize(syn))) {
            return key;
          }
        }
      }

      // Fuzzy match fallback
      const score = similarity(normLabel, normKey);
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    }
    return bestScore > 0.6 ? bestKey : null; // threshold
  }

  function fillField(input, value) {
    if (!input) return;
    const tag = input.tagName.toLowerCase();
    if (tag === "select") {
      let found = false;
      for (let option of input.options) {
        if (normalize(option.textContent) === normalize(value) ||
            normalize(option.value) === normalize(value)) {
          option.selected = true;
          found = true;
          break;
        }
      }
      if (!found && input.options.length > 0) {
        input.selectedIndex = 0; // fallback
      }
      input.dispatchEvent(new Event("change", { bubbles: true }));
    } else if (tag === "input" || tag === "textarea") {
      input.value = value;
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }

  // --- Map labels to inputs ---
  const labels = document.querySelectorAll("label");
  labels.forEach(label => {
    const matchKey = getMatchKey(label.innerText, Object.keys(formData));
    if (matchKey) {
      const inputId = label.getAttribute("for");
      let input = null;
      if (inputId) {
        input = document.getElementById(inputId);
      } else {
        input = label.querySelector("input, select, textarea");
      }
      fillField(input, formData[matchKey]);
    }
  });

  // --- Handle inputs without <label> ---
  const inputs = document.querySelectorAll("input, select, textarea");
  inputs.forEach(input => {
    const placeholder = normalize(input.getAttribute("placeholder") || "");
    const nameAttr = normalize(input.getAttribute("name") || "");
    const idAttr = normalize(input.id || "");

    for (const key in formData) {
      const normKey = normalize(key);

      // Check synonyms
      if (synonyms[key]) {
        for (let syn of synonyms[key]) {
          if (placeholder.includes(normalize(syn)) ||
              nameAttr.includes(normalize(syn)) ||
              idAttr.includes(normalize(syn))) {
            fillField(input, formData[key]);
            return;
          }
        }
      }

      // Direct key match
      if (placeholder.includes(normKey) || nameAttr.includes(normKey) || idAttr.includes(normKey)) {
        fillField(input, formData[key]);
      }
    }
  });

  alert("Form auto-filled ✅");
})();
