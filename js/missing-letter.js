function collectHanziChars(items) {
  var chars = [];
  items.forEach(function (item) {
    var word = item.zh || "";
    var i;
    for (i = 0; i < word.length; i++) {
      if (word[i] !== " " && chars.indexOf(word[i]) === -1) {
        chars.push(word[i]);
      }
    }
  });
  return chars;
}

function buildMissingLetterQuestion(item, allChars) {
  var word = item.zh;
  var positions = [];
  var i;
  for (i = 0; i < word.length; i++) {
    if (word[i] !== " ") {
      positions.push(i);
    }
  }
  var blankPos = positions[Math.floor(Math.random() * positions.length)];
  var correctChar = word[blankPos];

  var candidates = allChars.filter(function (c) { return c !== correctChar; });
  candidates = shuffleArray(candidates).slice(0, 3);
  var options = shuffleArray([correctChar].concat(candidates));

  var displayParts = [];
  for (i = 0; i < word.length; i++) {
    displayParts.push(i === blankPos ? "＿" : word[i]);
  }

  return { item: item, blankPos: blankPos, correctChar: correctChar, options: options, display: displayParts.join("") };
}

function renderMissingLetter(container, breadcrumbText, items, unitId, maxQuestions) {
  var allChars = collectHanziChars(items);
  var pool = pickQuestionPool(items, maxQuestions);
  var questions = pool.map(function (item) { return buildMissingLetterQuestion(item, allChars); });
  var qIndex = 0;
  var score = 0;
  var answered = false;
  var selectedWrong = null;
  var answersLog = [];
  var startedAt = new Date();
  var timerIntervalId = startActivityTimer(startedAt);
  var tabTracker = startTabSwitchTracker();

  function showQuestion() {
    draw();
    var q = questions[qIndex];
    playAudioUrlOrSpeak(q.item.audioZhUrl, q.item.zh, "zh-CN");
  }

  function draw() {
    container.innerHTML = "";

    var wrap = document.createElement("div");
    wrap.className = "quiz-wrap";
    wrap.appendChild(buildActivityHeader(startedAt, score));

    var q = questions[qIndex];

    var body = document.createElement("div");
    body.className = "quiz-body";

    var prompt = document.createElement("div");
    prompt.className = "quiz-prompt";

    var audioBtn = document.createElement("button");
    audioBtn.className = "audio-btn quiz-prompt-audio";
    audioBtn.type = "button";
    audioBtn.textContent = "▶";
    audioBtn.addEventListener("click", function () {
      playAudioUrlOrSpeak(q.item.audioZhUrl, q.item.zh, "zh-CN");
    });
    prompt.appendChild(audioBtn);

    var lineEl = document.createElement("div");
    lineEl.className = "quiz-question-word no-visual";
    lineEl.textContent = q.display + " — " + capitalizeFirst(q.item.vi);
    prompt.appendChild(lineEl);
    body.appendChild(prompt);

    var optionsEl = document.createElement("div");
    optionsEl.className = "quiz-options";

    q.options.forEach(function (optChar) {
      var btn = document.createElement("button");
      btn.className = "quiz-option quiz-option-meaning";
      btn.type = "button";
      var label = document.createElement("span");
      label.textContent = optChar;
      btn.appendChild(label);

      if (answered) {
        btn.disabled = true;
        btn.className += " disabled";
        if (optChar === q.correctChar) {
          btn.className += " correct";
          btn.appendChild(buildResultIcon(true));
        } else if (optChar === selectedWrong) {
          btn.className += " wrong";
          btn.appendChild(buildResultIcon(false));
        }
      }

      btn.addEventListener("click", function () {
        if (answered) {
          return;
        }
        answered = true;
        var isCorrect = optChar === q.correctChar;
        if (isCorrect) {
          score++;
        } else {
          selectedWrong = optChar;
        }
        answersLog.push({
          vocab_id: q.item.id,
          word_zh: q.item.zh,
          selected_label: optChar,
          is_correct: isCorrect
        });
        draw();

        setTimeout(function () {
          if (qIndex < questions.length - 1) {
            qIndex++;
            answered = false;
            selectedWrong = null;
            showQuestion();
          } else {
            showResult();
          }
        }, 1200);
      });

      optionsEl.appendChild(btn);
    });

    body.appendChild(optionsEl);
    wrap.appendChild(body);
    wrap.appendChild(buildProgressFooter(qIndex + 1, questions.length));
    container.appendChild(wrap);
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
      var newPool = pickQuestionPool(items, maxQuestions);
      questions = newPool.map(function (item) { return buildMissingLetterQuestion(item, allChars); });
      qIndex = 0;
      score = 0;
      answered = false;
      selectedWrong = null;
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
