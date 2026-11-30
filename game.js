
/* ==================================
   Math Boss Rush
   核心遊戲引擎
================================== */

// ---------- 遊戲基本設定 ----------

const MAX_HP = 150;
const GAME_TIME = 45;
const WRONG_TIME_PENALTY = 2;

// ---------- 遊戲狀態 ----------

let bossHP = MAX_HP;
let timeLeft = GAME_TIME;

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

const timerEl = document.getElementById("timer");
const comboEl = document.getElementById("combo");
const totalDamageEl = document.getElementById("totalDamage");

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
// 算數出題系統
// ==================================

/*
 * 所有題目都直接產生正確答案，
 * 不使用 eval()，避免執行任意字串。
 *
 * 出題種類：
 * 1. 加法
 * 2. 減法
 * 3. 乘法
 * 4. 整除
 * 5. 乘除混合
 * 6. 括號運算
 */

function generateQuestion() {

    const type = randomInt(1, 6);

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

            // 先乘除再加減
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

    hpText.textContent = `${bossHP} / ${MAX_HP}`;

    const hpPercent = (bossHP / MAX_HP) * 100;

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

    // 重新觸發 CSS 動畫
    bossCharacter.classList.remove("hit");

    void bossCharacter.offsetWidth;

    bossCharacter.classList.add("hit");

    // 傷害數字
    damageNumber.textContent = `-${damage}`;

    damageNumber.classList.remove("show");

    void damageNumber.offsetWidth;

    damageNumber.classList.add("show");

    // Boss 嘲諷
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

    /*
     * 基礎傷害 10
     * 每增加一次 Combo，增加 2 點傷害
     * 最高額外增加 10 點
     *
     * 例如：
     * Combo 1 = 10
     * Combo 2 = 12
     * Combo 3 = 14
     * Combo 6 以上 = 20
     */

    return 10 + Math.min((combo - 1) * 2, 10);
}


// ==================================
// 玩家答題
// ==================================

function submitAnswer(event) {

    if (event) {
        event.preventDefault();
    }

    // 防止遊戲結束或短時間重複提交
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

    // 答對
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

    // 扣除 Boss 血量
    bossHP = Math.max(0, bossHP - damage);

    totalDamage += damage;

    updateUI();

    bossHitEffect(damage);

    feedbackEl.textContent =
        `答對了！造成 ${damage} 點傷害！`;

    feedbackEl.className = "feedback correct";

    // Combo 提示
    if (combo >= 10) {
        comboMessage.textContent = `🔥 ${combo} COMBO！超神連擊！`;
    } else if (combo >= 5) {
        comboMessage.textContent = `⚡ ${combo} COMBO！攻勢猛烈！`;
    } else {
        comboMessage.textContent = `✨ ${combo} COMBO！繼續攻擊！`;
    }

    // 答對後檢查勝利
    if (bossHP <= 0) {

        endGame(true);

        return;
    }

    // 短暫顯示攻擊效果，再出下一題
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

    // 答錯扣除兩秒
    timeLeft = Math.max(0, timeLeft - WRONG_TIME_PENALTY);

    comboEl.textContent = combo;

    timerEl.textContent = timeLeft;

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

    // 如果扣時間後歸零，直接判定失敗
    if (timeLeft <= 0) {

        endGame(false);

        return;
    }

    // 顯示錯誤回饋後自動換題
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

    // 停止輸入
    answerInput.disabled = true;
    submitBtn.disabled = true;

    document.querySelectorAll("#keypad button").forEach(button => {
        button.disabled = true;
    });

    if (victory) {

        document.getElementById("resultIcon").textContent = "🏆";

        document.getElementById("resultTitle").textContent =
            "急殺成功！";

        document.getElementById("resultDescription").textContent =
            "你成功擊敗了數學魔王！";

        bossSpeech.textContent = "不可能！我竟然輸了！";

    } else {

        document.getElementById("resultIcon").textContent = "💀";

        document.getElementById("resultTitle").textContent =
            "討伐失敗！";

        document.getElementById("resultDescription").textContent =
            "時間到了！數學魔王逃過一劫！";

        bossSpeech.textContent = "哈哈哈！你還差得遠呢！";
    }

    document.getElementById("finalDamage").textContent =
        totalDamage;

    document.getElementById("finalCombo").textContent =
        maxCombo;

    document.getElementById("finalCorrect").textContent =
        correctCount;

    resultOverlay.classList.add("show");
}


// ==================================
// 重新開始遊戲
// ==================================

function restartGame() {

    clearInterval(timerInterval);

    clearTimeout(nextQuestionTimeout);

    bossHP = MAX_HP;

    timeLeft = GAME_TIME;

    combo = 0;

    maxCombo = 0;

    totalDamage = 0;

    correctCount = 0;

    questionCount = 0;

    gameRunning = true;

    isProcessing = false;

    // 重設介面
    answerInput.disabled = false;

    submitBtn.disabled = false;

    document.querySelectorAll("#keypad button").forEach(button => {
        button.disabled = false;
    });

    resultOverlay.classList.remove("show");

    hpFill.style.width = "100%";

    hpFill.style.background =
        "linear-gradient(90deg, #ff3d63, #ff845a)";

    bossSpeech.textContent = "哼！你能算出我的題目嗎？";

    comboMessage.textContent = "準備開始戰鬥！";

    updateUI();

    newQuestion();

    startTimer();
}


// ==================================
// 畫面數字鍵盤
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


// ==================================
// 鍵盤 Enter 送出
// ==================================

answerForm.addEventListener("submit", submitAnswer);


// ==================================
// 重新挑戰按鈕
// ==================================

document.getElementById("restartBtn").addEventListener(
    "click",
    restartGame
);


// ==================================
// 初始化遊戲
// ==================================

// 頁面開啟後直接開始第一場 Boss 戰
restartGame();
