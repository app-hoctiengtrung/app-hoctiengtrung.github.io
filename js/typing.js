function normalizeForCompare(str) {
  str = (str || "").toLowerCase().trim();
  str = str.normalize("NFD").replace(/[̀-ͯ]/g, "");
  str = str.replace(/đ/g, "d");
  str = str.replace(/[^a-z0-9]+/g, " ").trim();
  return str;
}

function renderTyping(container, breadcrumbText, items, unitId, maxQuestions) {
  var questions = pickQuestionPool(items, maxQuestions);
  var qIndex = 0;
  var score = 0;
  var answered = false;
  var lastAnswerText = "";
  var answersLog = [];
  var startedAt = new Date();
  var timerIntervalId = startActivityTimer(startedAt);
  var tabTracker = startTabSwitchTracker();

  function showQuestion() {
    draw();
    var item = questions[qIndex];
    playAudioUrlOrSpeak(item.audioZhUrl, item.zh, "zh-CN");
  }

  function draw() {
    container.innerHTML = "";

    var wrap = document.createElement("div");
    wrap.className = "quiz-wrap";
    wrap.appendChild(buildActivityHeader(startedAt, score));

    var item = questions[qIndex];

    var body = document.createElement("div");
    body.className = "quiz-body";

    var prompt = document.createElement("div");
    prompt.className = "quiz-prompt";

    var audioBtn = document.createElement("button");
    audioBtn.className = "audio-btn quiz-prompt-audio";
    audioBtn.type = "button";
    audioBtn.textContent = "▶";
    audioBtn.addEventListener("click", function () {
      playAudioUrlOrSpeak(item.audioZhUrl, item.zh, "zh-CN");
    });
    prompt.appendChild(audioBtn);

    var lineEl = document.createElement("div");
    lineEl.className = "quiz-question-word no-visual";
    lineEl.textContent = item.zh + (item.pinyin ? " " + item.pinyin : "");
    prompt.appendChild(lineEl);

    body.appendChild(prompt);

    var hint = document.createElement("div");
    hint.className = "fc-hint";
    hint.textContent = "Nghe và gõ nghĩa tiếng Việt của từ này";
    body.appendChild(hint);

    var input = document.createElement("input");
    input.type = "text";
    input.className = "admin-inline-input";
    input.style.cssText = "font-size:20px; padding:10px; width:100%; max-width:400px; margin-top:12px; box-sizing:border-box;";
    input.disabled = answered;
    if (answered) {
      input.value = lastAnswerText;
    }
    body.appendChild(input);

    var feedback = document.createElement("div");
    feedback.className = "result-extra-line";
    feedback.style.marginTop = "10px";
    body.appendChild(feedback);

    if (answered) {
      var isCorrect = normalizeForCompare(lastAnswerText) === normalizeForCompare(item.vi);
      feedback.className += isCorrect ? "" : " result-extra-warn";
      feedback.textContent = isCorrect
        ? "✓ Chính xác!"
        : "✗ Đáp án đúng: " + item.vi;
    }

    var submitBtn = document.createElement("button");
    submitBtn.className = "quiz-continue-btn";
    submitBtn.type = "button";
    submitBtn.textContent = answered ? "Câu tiếp theo →" : "Kiểm tra";
    submitBtn.style.marginTop = "12px";
    body.appendChild(submitBtn);

    function submit() {
      if (answered) {
        goNext();
        return;
      }
      lastAnswerText = input.value;
      answered = true;
      var isCorrect = normalizeForCompare(lastAnswerText) === normalizeForCompare(item.vi);
      if (isCorrect) {
        score++;
      }
      answersLog.push({
        vocab_id: item.id,
        word_zh: item.zh,
        selected_label: lastAnswerText,
        is_correct: isCorrect
      });
      draw();
    }

    submitBtn.addEventListener("click", submit);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        submit();
      }
    });

    wrap.appendChild(body);
    wrap.appendChild(buildProgressFooter(qIndex + 1, questions.length));
    container.appendChild(wrap);

    if (!answered) {
      input.focus();
    }
  }

  function goNext() {
    if (qIndex < questions.length - 1) {
      qIndex++;
      answered = false;
      showQuestion();
    } else {
      showResult();
    }
  }

  function showResult() {
    clearInterval(timerIntervalId);
    tabTracker.stop();

    container.innerHTML = "";

    var wrap = document.createElement("div");
    wrap.className = "quiz-wrap quiz-result";

    var title = document.createElement("h2");
    title.textContent = "Kết quả";
    wrap.appendChild(title);
    wrap.appendChild(buildResultMeta(breadcrumbText));

    var scoreBig = document.createElement("div");
    scoreBig.className = "score-big";
    scoreBig.textContent = score + " / " + questions.length;
    wrap.appendChild(scoreBig);

    var p = document.createElement("p");
    p.textContent = score === questions.length ? "Xuất sắc! Bạn trả lời đúng hết!" : "Cố lên, làm lại để nhớ thêm nhé!";
    wrap.appendChild(p);

    wrap.appendChild(buildDurationLine(startedAt));
    wrap.appendChild(buildAnswerBreakdown(answersLog));

    var retryBtn = document.createElement("button");
    retryBtn.className = "quiz-continue-btn";
    retryBtn.type = "button";
    retryBtn.textContent = "Làm lại";
    retryBtn.addEventListener("click", function () {
      questions = pickQuestionPool(items, maxQuestions);
      qIndex = 0;
      score = 0;
      answered = false;
      answersLog = [];
      startedAt = new Date();
      timerIntervalId = startActivityTimer(startedAt);
      tabTracker = startTabSwitchTracker();
      showQuestion();
    });
    wrap.appendChild(retryBtn);

    container.appendChild(wrap);
  }

  showQuestion();
}
