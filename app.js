
let sets = [];
let currentSet = null;
let mathJaxReady = false;

// Log KaTeX status
console.log('App.js starting...');
console.log('window.katex:', window.katex);

// Listen for KaTeX load
setTimeout(() => {
    if (window.katex) {
        console.log('✓ KaTeX loaded');
        mathJaxReady = true;
    } else {
        console.warn('⚠ KaTeX not loaded');
    }
}, 500);

document.addEventListener('DOMContentLoaded', function() {
    console.log('DOMContentLoaded fired');
    setTimeout(() => loadSets(), 100);
});

// Helper function to safely render math with KaTeX
function rerender() {
    if (!window.katex) return;
    
    try {
        // Find all elements with math content
        const cards = document.querySelectorAll('.display');
        cards.forEach(card => {
            renderMathInElement(card);
        });
    } catch (err) {
        console.error('KaTeX error:', err);
    }
}

function renderMathInElement(element) {
    if (!window.katex) return;
    
    const text = element.innerText || element.textContent;
    if (!text) return;
    
    let html = text;
    
    // Process $$...$$ (display math) - including matrices
    html = html.replace(/\$\$([\s\S]*?)\$\$/g, (match, math) => {
        try {
            const rendered = window.katex.renderToString(math.trim(), {
                throwOnError: false,
                displayMode: true
            });
            return `<span style="display: inline-block; margin: 0 2px;">${rendered}</span>`;
        } catch (e) {
            console.error('KaTeX render error:', e, 'for math:', math);
            return match;
        }
    });
    
    // Only update if content changed
    if (html !== text) {
        element.innerHTML = html;
    }
}

// ---------- LOAD SET LIST ----------
async function loadSets() {
  // MANUAL list (browser limitation)
  sets = ["test1.json","multi-chap15.json","a.json"]; // add more filenames here

    const container = document.getElementById("sets");
    container.innerHTML = "";

    for (let name of sets) {
        const res = await fetch("sets/" + name);
        const data = await res.json();

        let row = document.createElement("div");
        row.className = "row";

        row.innerHTML = `
        <b>${data.name}</b> | ${data.last_modified || ""}
        <button onclick="editSet('${name}')">Edit</button>
        <button onclick="practiceSet('${name}')">Practice</button>
        `;

        container.appendChild(row);
    }
}

// ---------- CREATE ----------
function createNewSet() {
    openEditor({
        name: "New Set",
        cards: []
    }, null);
}

// ---------- EDIT ----------
async function editSet(filename) {
    const res = await fetch("sets/" + filename);
    const data = await res.json();
    openEditor(data, filename);
}

function openEditor(data, filename) {
    const app = document.getElementById("app");

    app.innerHTML = `
        <h2>Edit Set</h2>
        <input id="setName" value="${data.name}">
        <div id="cards"></div>
        <button onclick="addRow()">➕ Add Row</button>
        <br>
        <button onclick="saveSet('${filename || ""}')">💾 Save</button>
        <button onclick="back()">⬅ Back</button>
    `;

    window.editorCards = data.cards.slice();

    renderEditor();
}

function renderEditor() {
    const container = document.getElementById("cards");
    container.innerHTML = "";

    editorCards.forEach((card, i) => {
        let row = document.createElement("div");
        row.className = "editor-card";

        row.innerHTML = `
        <div class="card-field">
            <div class="display term-display" onclick="editField(${i}, 'term')">${card.term}</div>
            <input 
                type="text"
                class="edit-input term-input" 
                style="display:none"
                value="${card.term.replace(/"/g, '&quot;')}" 
                onchange="updateCard(${i}, 'term', this.value)"
                onblur="showDisplay(${i}, 'term')"
            >
        </div>
        <div class="card-field">
            <div class="display definition-display" onclick="editField(${i}, 'definition')">${card.definition}</div>
            <input 
                type="text"
                class="edit-input definition-input" 
                style="display:none"
                value="${card.definition.replace(/"/g, '&quot;')}" 
                onchange="updateCard(${i}, 'definition', this.value)"
                onblur="showDisplay(${i}, 'definition')"
            >
        </div>
        `;

        container.appendChild(row);
    });

    // Render all terms and definitions uniformly
    editorCards.forEach((card, i) => {
        showDisplay(i, 'term');
        showDisplay(i, 'definition');
    });

    setTimeout(() => rerender(), 100);

    setTimeout(() => rerender(), 100);
}

function updateCard(i, field, value) {
    editorCards[i][field] = value;
}

function editField(cardIndex, fieldType) {
    const display = document.querySelector(`.${fieldType}-display`);
    const input = document.querySelector(`.${fieldType}-input`);
    
    // Find the correct elements within the card
    const card = document.querySelectorAll('.editor-card')[cardIndex];
    const fieldDisplay = card.querySelector(`.${fieldType}-display`);
    const fieldInput = card.querySelector(`.${fieldType}-input`);
    
    if (fieldDisplay && fieldInput) {
        fieldDisplay.style.display = "none";
        fieldInput.style.display = "block";
        fieldInput.focus();
    }
}

function showDisplay(cardIndex, fieldType) {
    const card = document.querySelectorAll('.editor-card')[cardIndex];
    const fieldDisplay = card.querySelector(`.${fieldType}-display`);
    const fieldInput = card.querySelector(`.${fieldType}-input`);
    
    if (fieldDisplay && fieldInput) {
        fieldDisplay.innerHTML = editorCards[cardIndex][fieldType];
        fieldDisplay.style.display = "block";
        fieldInput.style.display = "none";
        setTimeout(() => rerender(), 0);
    }
}

function addRow() {
    editorCards.push({ term: "", definition: "" });
    renderEditor();
}

// ---------- SAVE (DOWNLOAD FILE) ----------
function saveSet(filename) {
    const name = document.getElementById("setName").value;

    const data = {
        name: name,
        last_modified: new Date().toISOString().split("T")[0],
        cards: editorCards
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const a = document.createElement("a");

    a.href = URL.createObjectURL(blob);
    a.download = (filename || name + ".json");

    a.click();

    alert("Saved! Move file into /sets folder if needed.");
    back();
}

// ---------- PRACTICE ----------
let order = [];
let index = 0;
let showingTerm = true;

async function practiceSet(filename) {
    const res = await fetch("sets/" + filename);
    currentSet = await res.json();

    order = currentSet.cards.map((_, i) => i);
    shuffle(order);

    index = 0;
    showingTerm = true;
        document.getElementById("sets").style.display = "none";
    showCard();
}

function showCard() {
    const app = document.getElementById("app");

    if (index >= order.length) {
    app.innerHTML = `
        <div id="overlay"></div>
        <div class="modal">
        <h2>set study finished</h2>
        <button onclick="back()">Back</button>
        </div>
    `;
    return;
    }

    let card = currentSet.cards[order[index]];
    let text = showingTerm ? card.term : card.definition;

    app.innerHTML = `
        <div id="overlay"></div>
        <div class="modal">
            <h2>${currentSet.name}</h2>

            <div class="card" onclick="flip()">${text}</div>

            <button onclick="flip()">Flip (Space)</button>
            <br>

            <button onclick="answer(1)">Got it (1)</button>
            <button onclick="answer(2)">Missed (2)</button>
            <br>

            <button onclick="back()">Exit</button>
        </div>
    `;

  setTimeout(() => rerender(), 0);
}

// SPACE to flip
document.addEventListener("keydown", (e) => {
    if (!currentSet) return;

    if (e.code === "Space") {
        e.preventDefault();
        flip();
    }

    if (e.key === "1") answer(1);
    if (e.key === "2") answer(2);
});

function flip() {
    showingTerm = !showingTerm;
    showCard();
}

function answer(choice) {
    if (choice === 2) {
        let insertPos = Math.min(index + rand(5,10), order.length);
        order.splice(insertPos, 0, order[index]);
    }

    index++;
    showingTerm = true;
    showCard();
}

// ---------- UTIL ----------
function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        let j = Math.floor(Math.random() * i);
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
}

function rand(a,b){
    return Math.floor(Math.random()*(b-a+1))+a;
}

function back() {
    currentSet = null;
    document.getElementById("app").innerHTML = "";
    document.getElementById("sets").style.display = "block";
    loadSets();
}

// ---------- INIT ----------
// loadSets() is called by initMathJax() once MathJax is ready