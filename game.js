/* ==================================
   Math Boss Rush
   核心遊戲引擎（含關卡選單）
================================== */

// ---------- 關卡資料設定 ----------

const STAGES = [
    {
        id: 1,
        code: "STAGE 01",
        stars: "★☆☆",
        tierClass: "tier-1",
        bossName: "見習史萊姆王",
        bossLevel: "LV. 15",
        description: "基礎加減與九九乘法暖身，適合剛放下計算機的大腦！",
        maxHP: 120,
        time: 45,
        wrongPenalty: 2,
        questionTypes: [1, 2, 3], // 加、減、乘
        introSpeech: "咕嚕！先從加減乘開始活動腦袋吧！"
    },
    {
        id: 2,
        code: "STAGE 02",
        stars: "★★☆",
        tierClass: "tier-2",
        bossName: "算力魔導士",
        bossLevel: "LV. 50",
        description: "加入整除題型與進階計算，考驗心算穩定度與連擊節奏。",
        maxHP: 180,
        time: 50,
        wrongPenalty: 2,
        questionTypes: [1, 2, 3, 4], // 加、減、乘、除
        introSpeech: "哼！乘除交錯的題目，你跟得上嗎？"
    },
    {
        id: 3,
        code: "STAGE 03",
        stars: "★★★",
        tierClass: "tier-3",
        bossName: "混沌計算魔王",
        bossLevel: "LV. 99",
        description: "全題型解放！包含先乘除後加減與括號運算的極限急殺。",
        maxHP: 240,
        time: 55,
        wrongPenalty: 3,
        questionTypes: [1, 2, 3, 4, 5, 6], // 全部題型含四則與括號
        introSpeech: "看清楚括號與先乘除！別被算式騙了！"
    }
];

// ---------- 遊戲狀態 ----------

let currentStage = STAGES[0];

let bossHP = currentStage.maxHP;
let timeLeft = currentStage.time;

let combo = 0;
let maxCombo = 0;
let totalDamage = 0;
let correctCount = 0;
let questionCount = 0;

let currentAnswer = 0;

let gameRunning = false;
let isProcessing = false;

let timerInterval = null;
let nextQuestionTimeout = null;


// ---------- HTML 元素 ----------

const menuScreen = document.getElementById("menuScreen");
const battleScreen = document.getElementById("battleScreen");
const stageListEl = document.getElementById("stageList");

const levelTagEl = document.getElementById("levelTag");
const backHomeBtn = document.getElementById("backHomeBtn");

const timerEl = document.getElementById("timer");
const comboEl = document.getElementById("combo");
const totalDamageEl = document.getElementById("totalDamage");

const bossDifficultyEl = document.getElementById("bossDifficulty");
const bossNameEl = document.getElementById("bossName");
const bossLevelEl = document.getElementById("bossLevel");

const hpText = document.getElementById("hpText");
const hpFill = document.getElementById("hpFill");

const questionEl = document.getElementById("question");
const questionNumberEl = document.getElementById("questionNumber");

const answerInput = document.getElementById("answerInput");
const answerForm = document.getElementById("answerForm");
const submitBtn = document.getElementById("submitBtn");

const feedbackEl = document.getElementById("feedback");
const comboMessage = document.getElementById("comboMessage");

const bossCharacter = document.getElementById("bossCharacter");
const damageNumber = document.getElementById("damageNumber");
const bossSpeech = document.getElementById("bossSpeech");

const resultOverlay = document.getElementById("resultOverlay");


// ==================================
// 隨機數工具
// ==================================

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function randomItem(array) {
    return array[randomInt(0, array.length - 1)];
}


// ==================================
// 渲染主畫面關卡列表
// ==================================

function renderStageMenu() {
    stageListEl.innerHTML = "";

    STAGES.forEach((stage) => {
        const card = document.createElement("button");
        card.type = "button";
        card.className = "stage-card";

        card.innerHTML = `
            <div class="stage-card-left">
                <div class="stage-top-row">
                    <span class="stage-badge">${stage.code}</span>
                    <span class="stage-stars" aria-label="難度 ${stage.stars}">${stage.stars}</span>
                </div>
                <h3>${stage.bossName}</h3>
                <p class="stage-desc">${stage.description}</p>
                <div class="stage-meta">
                    <span>❤️ HP ${stage.maxHP}</span>
                    <span>⏱ 限時 ${stage.time} 秒</span>
                    <span>⚠️ 答錯 -${stage.wrongPenalty} 秒</span>
                </div>
            </div>
            <span class="stage-play-arrow">⚔️ 挑戰</span>
        `;

        card.addEventListener("click", () => {
            startStage(stage);
        });

        stageListEl.appendChild(card);
    });
}


// ==================================
// 切換畫面：回到主畫面 / 進入關卡
// ==================================

function showMenu() {
    gameRunning = false;
    isProcessing = false;

    clearInterval(timerInterval);
    clearTimeout(nextQuestionTimeout);

    resultOverlay.classList.remove("show");
    battleScreen.classList.add("hidden");
    menuScreen.classList.remove("hidden");

    levelTagEl.textContent = "SELECT STAGE";
    backHomeBtn.classList.add("hidden");
}

function startStage(stage) {
    currentStage = stage;

    menuScreen.classList.add("hidden");
    battleScreen.classList.remove("hidden");

    levelTagEl.textContent = `${stage.code} ${stage.stars}`;
    backHomeBtn.classList.remove("hidden");

    // 更新 Boss 資訊與外觀等級
    bossDifficultyEl.textContent = `${stage.stars} DIFFICULTY`;
    bossNameEl.textContent = stage.bossName;
    bossLevelEl.textContent = stage.bossLevel;

    bossCharacter.classList.remove("tier-1", "tier-2", "tier-3");
    bossCharacter.classList.add(stage.tierClass);

    restartGame();
}


// ==================================
// 算數出題系統
// ==================================

function generateQuestion() {

    const type = randomItem(currentStage.questionTypes);

    let a, b, c, answer, expression;

    switch (type) {

        // 加法
        case 1:
            a = randomInt(5, 49);
            b = randomInt(5, 49);

            answer = a + b;
            expression = `${a} + ${b}`;
            break;

        // 減法：保證非負數
        case 2:
            a = randomInt(10, 99);
            b = randomInt(1, a);

            answer = a - b;
            expression = `${a} - ${b}`;
            break;

        // 乘法
        case 3:
            a = randomInt(2, 12);
            b = randomInt(2, 12);

            answer = a * b;
            expression = `${a} × ${b}`;
            break;

        // 除法：保證整除
        case 4:
            b = randomInt(2, 10);
            c = randomInt(2, 12);

            a = b * c;

            answer = a / b;
            expression = `${a} ÷ ${b}`;
            break;

        // 混合四則運算
        case 5:
            a = randomInt(2, 10);
            b = randomInt(2, 10);
            c = randomInt(2, 5);

            answer = a + b * c;
            expression = `${a} + ${b} × ${c}`;
            break;

        // 括號運算
        case 6:
            a = randomInt(2, 10);
            b = randomInt(1, 10);
            c = randomInt(2, 5);

            answer = (a + b) * c;
            expression = `(${a} + ${b}) × ${c}`;
            break;
    }

    return {
        expression,
        answer
    };
}


// ==================================
// 更新題目
// ==================================

function newQuestion() {

    if (!gameRunning) return;

    const data = generateQuestion();

    currentAnswer = data.answer;

    questionCount++;

    questionEl.textContent = data.expression;

    questionNumberEl.textContent =
        `QUESTION ${String(questionCount).padStart(2, "0")}`;

    answerInput.value = "";

    answerInput.focus();

    feedbackEl.textContent = "算出正確答案，攻擊魔王！";
    feedbackEl.className = "feedback";
}


// ==================================
// 更新畫面狀態
// ==================================

function updateUI() {

    timerEl.textContent = timeLeft;

    comboEl.textContent = combo;

    totalDamageEl.textContent = totalDamage;

    hpText.textContent = `${bossHP} / ${currentStage.maxHP}`;

    const hpPercent = (bossHP / currentStage.maxHP) * 100;

    hpFill.style.width = `${hpPercent}%`;

    // 血量越低，血條顏色越偏紅
    if (hpPercent <= 30) {
        hpFill.style.background =
            "linear-gradient(90deg, #ff2525, #ff6868)";
    }

    // 時間不足時變紅
    timerEl.style.color =
        timeLeft <= 10 ? "#ff5555" : "#ffd166";
}


// ==================================
// Boss 受擊效果
// ==================================

function bossHitEffect(damage) {

    bossCharacter.classList.remove("hit");
    void bossCharacter.offsetWidth;
    bossCharacter.classList.add("hit");

    damageNumber.textContent = `-${damage}`;
    damageNumber.classList.remove("show");
    void damageNumber.offsetWidth;
    damageNumber.classList.add("show");

    bossSpeech.textContent = randomItem([
        "可惡！你居然算對了！",
        "這點傷害算什麼！",
        "別以為這樣就能打敗我！",
        "哼！再來一題！"
    ]);
}


// ==================================
// Combo 系統
// ==================================

function calculateDamage() {
    return 10 + Math.min((combo - 1) * 2, 10);
}


// ==================================
// 玩家答題
// ==================================

function submitAnswer(event) {

    if (event) {
        event.preventDefault();
    }

    if (!gameRunning || isProcessing) return;

    const value = answerInput.value.trim();

    if (value === "") {
        feedbackEl.textContent = "請先輸入答案！";
        feedbackEl.className = "feedback wrong";
        return;
    }

    const playerAnswer = Number(value);

    if (!Number.isSafeInteger(playerAnswer)) {
        feedbackEl.textContent = "請輸入有效的整數答案！";
        feedbackEl.className = "feedback wrong";
        return;
    }

    isProcessing = true;

    if (playerAnswer === currentAnswer) {
        handleCorrect();
    } else {
        handleWrong();
    }
}


// ==================================
// 答對處理
// ==================================

function handleCorrect() {

    combo++;
    correctCount++;
    maxCombo = Math.max(maxCombo, combo);

    const damage = calculateDamage();

    bossHP = Math.max(0, bossHP - damage);
    totalDamage += damage;

    updateUI();
    bossHitEffect(damage);

    feedbackEl.textContent = `答對了！造成 ${damage} 點傷害！`;
    feedbackEl.className = "feedback correct";

    if (combo >= 10) {
        comboMessage.textContent = `🔥 ${combo} COMBO！超神連擊！`;
    } else if (combo >= 5) {
        comboMessage.textContent = `⚡ ${combo} COMBO！攻勢猛烈！`;
    } else {
        comboMessage.textContent = `✨ ${combo} COMBO！繼續攻擊！`;
    }

    if (bossHP <= 0) {
        endGame(true);
        return;
    }

    nextQuestionTimeout = setTimeout(() => {
        if (!gameRunning) return;
        isProcessing = false;
        newQuestion();
    }, 650);
}


// ==================================
// 答錯處理
// ==================================

function handleWrong() {

    const previousCombo = combo;
    combo = 0;

    timeLeft = Math.max(0, timeLeft - currentStage.wrongPenalty);

    feedbackEl.textContent =
        `答錯了！正確答案是 ${currentAnswer}，連擊中斷！`;
    feedbackEl.className = "feedback wrong";

    comboMessage.textContent =
        previousCombo > 0
            ? "💔 Combo 中斷！重新累積連擊吧！"
            : "再接再厲！";

    bossSpeech.textContent = randomItem([
        "哈哈哈！算錯了吧！",
        "你的數學還不夠強！",
        "時間正在流逝喔！",
        "再想清楚一點！"
    ]);

    updateUI();

    if (timeLeft <= 0) {
        endGame(false);
        return;
    }

    nextQuestionTimeout = setTimeout(() => {
        if (!gameRunning) return;
        isProcessing = false;
        newQuestion();
    }, 1200);
}


// ==================================
// 倒數計時器
// ==================================

function startTimer() {

    clearInterval(timerInterval);

    timerInterval = setInterval(() => {

        if (!gameRunning) return;

        timeLeft--;

        updateUI();

        if (timeLeft <= 0) {
            timeLeft = 0;
            updateUI();
            endGame(false);
        }

    }, 1000);
}


// ==================================
// 遊戲結束
// ==================================

function endGame(victory) {

    if (!gameRunning) return;

    gameRunning = false;
    isProcessing = true;

    clearInterval(timerInterval);
    clearTimeout(nextQuestionTimeout);

    answerInput.disabled = true;
    submitBtn.disabled = true;

    document.querySelectorAll("#keypad button").forEach(button => {
        button.disabled = true;
    });

    if (victory) {
        document.getElementById("resultIcon").textContent = "🏆";
        document.getElementById("resultTitle").textContent = "急殺成功！";
        document.getElementById("resultDescription").textContent =
            `你成功擊敗了「${currentStage.bossName}」（${currentStage.stars}）！`;
        bossSpeech.textContent = "不可能！我竟然輸了！";
    } else {
        document.getElementById("resultIcon").textContent = "💀";
        document.getElementById("resultTitle").textContent = "討伐失敗！";
        document.getElementById("resultDescription").textContent =
            `時間到了！「${currentStage.bossName}」逃過一劫！`;
        bossSpeech.textContent = "哈哈哈！你還差得遠呢！";
    }

    document.getElementById("finalDamage").textContent = totalDamage;
    document.getElementById("finalCombo").textContent = maxCombo;
    document.getElementById("finalCorrect").textContent = correctCount;

    resultOverlay.classList.add("show");
}


// ==================================
// 重新開始當前關卡
// ==================================

function restartGame() {

    clearInterval(timerInterval);
    clearTimeout(nextQuestionTimeout);

    bossHP = currentStage.maxHP;
    timeLeft = currentStage.time;

    combo = 0;
    maxCombo = 0;
    totalDamage = 0;
    correctCount = 0;
    questionCount = 0;

    gameRunning = true;
    isProcessing = false;

    answerInput.disabled = false;
    submitBtn.disabled = false;

    document.querySelectorAll("#keypad button").forEach(button => {
        button.disabled = false;
    });

    resultOverlay.classList.remove("show");

    hpFill.style.width = "100%";
    hpFill.style.background =
        "linear-gradient(90deg, #ff3d63, #ff845a)";

    bossSpeech.textContent = currentStage.introSpeech;
    comboMessage.textContent = "準備開始戰鬥！";

    updateUI();
    newQuestion();
    startTimer();
}


// ==================================
// 事件綁定
// ==================================

document.getElementById("keypad").addEventListener("click", (event) => {

    const button = event.target.closest("button");

    if (!button || !gameRunning || isProcessing) return;

    const key = button.dataset.key;

    if (key === "clear") {
        answerInput.value = "";
    } else if (key === "back") {
        answerInput.value = answerInput.value.slice(0, -1);
    } else {
        answerInput.value += key;
    }

    answerInput.focus();
});

answerForm.addEventListener("submit", submitAnswer);

document.getElementById("restartBtn").addEventListener("click", restartGame);
document.getElementById("menuBtn").addEventListener("click", showMenu);
backHomeBtn.addEventListener("click", showMenu);


// ==================================
// 初始化：顯示主畫面關卡選單
// ==================================

renderStageMenu();
showMenu();