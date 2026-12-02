import { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useAudioPlayer } from "expo-audio";
import { ScreenContainer } from "@/components/screen-container";
import { RunnerField } from "@/components/game/RunnerField";
import {
  createRunnerState,
  resolveRunnerQuestion,
  tickRunner,
  type Lane,
  type RunnerAction,
  type RunnerState,
} from "@/lib/game/engine";
import {
  pickHistoryQuestion,
  type HistoryQuestion,
} from "@/lib/game/questions";
import {
  addGameRecord,
  DEFAULT_PROFILE,
  loadPlayerProfile,
  savePlayerProfile,
  type GameRecord,
  type PlayerProfile,
} from "@/lib/game/profile";

const C = {
  bg: "#081914",
  panel: "#10271F",
  panelSoft: "#17372C",
  line: "#28513F",
  white: "#F5F4E8",
  muted: "#ADC1B2",
  gold: "#F1CB67",
  grass: "#16724C",
  mint: "#78D3A3",
  red: "#EF7777",
};

type Page =
  | "home"
  | "howto"
  | "leaderboard"
  | "playing"
  | "question"
  | "gameover";
type QuestionMode = "challenge" | "rescue";

const formatClock = (elapsedMs: number) => {
  const seconds = Math.floor(elapsedMs / 1_000);
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

export default function HomeScreen() {
  const [profile, setProfile] = useState<PlayerProfile>(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [isPreparing, setIsPreparing] = useState(true);
  const [loadingPercent, setLoadingPercent] = useState(0);
  const [loadingAnimationDone, setLoadingAnimationDone] = useState(false);
  const [page, setPage] = useState<Page>("home");
  const [lane, setLane] = useState<Lane>(1);
  const [runner, setRunner] = useState<RunnerState>(() => createRunnerState());
  const [playerAction, setPlayerAction] = useState<RunnerAction>(null);
  const [question, setQuestion] = useState<HistoryQuestion | null>(null);
  const [questionMode, setQuestionMode] = useState<QuestionMode>("challenge");
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [answerCorrect, setAnswerCorrect] = useState<boolean | null>(null);
  const [lastRun, setLastRun] = useState<GameRecord | null>(null);
  const [showGreeting, setShowGreeting] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const loadingProgress = useRef(new Animated.Value(0)).current;
  const decorationMotion = useRef(new Animated.Value(0)).current;
  const musicPlayer = useAudioPlayer(
    require("../../assets/audio/tab_leh_bahebak.mp3"),
  );

  const runnerRef = useRef(runner);
  const laneRef = useRef<Lane>(1);
  const actionRef = useRef<RunnerAction>(null);
  const profileRef = useRef(profile);
  const actionTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedThisRun = useRef(false);

  const replaceRunner = useCallback((next: RunnerState) => {
    runnerRef.current = next;
    setRunner(next);
  }, []);

  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  useEffect(() => {
    let mounted = true;
    void loadPlayerProfile()
      .then((saved) => {
        if (mounted) setProfile(saved);
      })
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const listener = loadingProgress.addListener(({ value }) => {
      setLoadingPercent(Math.round(value));
    });
    const animation = Animated.timing(loadingProgress, {
      toValue: 100,
      duration: 1_450,
      useNativeDriver: false,
    });
    animation.start(({ finished }) => {
      if (finished) setLoadingAnimationDone(true);
    });
    return () => {
      animation.stop();
      loadingProgress.removeListener(listener);
    };
  }, [loadingProgress]);

  useEffect(() => {
    if (!loaded || !loadingAnimationDone) return;
    const timer = setTimeout(() => setIsPreparing(false), 260);
    return () => clearTimeout(timer);
  }, [loaded, loadingAnimationDone]);

  useEffect(() => {
    const float = Animated.loop(
      Animated.sequence([
        Animated.timing(decorationMotion, {
          toValue: 1,
          duration: 1_650,
          useNativeDriver: true,
        }),
        Animated.timing(decorationMotion, {
          toValue: 0,
          duration: 1_650,
          useNativeDriver: true,
        }),
      ]),
    );
    float.start();
    return () => float.stop();
  }, [decorationMotion]);

  useEffect(() => {
    if (!loaded) return;
    const timer = setTimeout(() => {
      void savePlayerProfile(profile).catch(() => undefined);
    }, 250);
    return () => clearTimeout(timer);
  }, [profile, loaded]);

  useEffect(() => {
    if (!showGreeting) return;
    const timer = setTimeout(() => setShowGreeting(false), 6_000);
    return () => clearTimeout(timer);
  }, [showGreeting]);

  useEffect(() => {
    try {
      if (!musicEnabled) {
        musicPlayer.pause();
        return;
      }
      musicPlayer.loop = true;
      musicPlayer.volume = 0.28;
      musicPlayer.play();
    } catch {
      setMusicEnabled(false);
    }
    return () => {
      try {
        musicPlayer.pause();
      } catch {
        // Ignore native audio teardown races.
      }
    };
  }, [musicEnabled, musicPlayer]);

  useEffect(
    () => () => {
      if (actionTimer.current) clearTimeout(actionTimer.current);
    },
    [],
  );

  const moveLane = useCallback(
    (direction: -1 | 1) => {
      if (page !== "playing") return;
      const next = Math.max(
        0,
        Math.min(2, laneRef.current + direction),
      ) as Lane;
      laneRef.current = next;
      setLane(next);
    },
    [page],
  );

  const performAction = useCallback(
    (action: Exclude<RunnerAction, null>) => {
      if (page !== "playing") return;
      actionRef.current = action;
      setPlayerAction(action);
      if (actionTimer.current) clearTimeout(actionTimer.current);
      actionTimer.current = setTimeout(() => {
        actionRef.current = null;
        setPlayerAction(null);
        actionTimer.current = null;
      }, 760);
    },
    [page],
  );

  const finishMatch = useCallback((finalState: RunnerState) => {
    if (savedThisRun.current) return;
    savedThisRun.current = true;
    const playedAt = new Date().toISOString();
    const playerName = profileRef.current.playerName.trim() || "لاعب Mo7dy";
    const record: GameRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: playerName.slice(0, 24),
      score: Math.max(0, Math.floor(finalState.score)),
      coins: Math.max(0, Math.floor(finalState.coins)),
      distance: Math.max(0, Math.floor(finalState.distance)),
      playedAt,
    };
    setLastRun(record);
    setProfile((current) => addGameRecord(current, record));
    setPage("gameover");
  }, []);

  const openQuestion = useCallback((mode: QuestionMode) => {
    setQuestionMode(mode);
    setQuestion(pickHistoryQuestion());
    setSelectedAnswer(null);
    setAnswerCorrect(null);
    setPage("question");
  }, []);

  useEffect(() => {
    if (page !== "playing") return;
    let lastFrame = Date.now();
    const timer = setInterval(() => {
      const now = Date.now();
      const deltaMs = Math.max(1, Math.min(120, now - lastFrame));
      lastFrame = now;
      const previous = runnerRef.current;
      const result = tickRunner(
        previous,
        deltaMs,
        laneRef.current,
        actionRef.current,
      );
      replaceRunner(result.state);

      const cupEvent = result.events.find((event) => event.type === "cup");
      if (cupEvent) {
        openQuestion("challenge");
        return;
      }
      const crashEvent = result.events.find((event) => event.type === "crash");
      if (crashEvent) {
        if (previous.rescued) finishMatch(result.state);
        else openQuestion("rescue");
        return;
      }
      if (result.state.finished) finishMatch(result.state);
    }, 45);
    return () => clearInterval(timer);
  }, [page, finishMatch, openQuestion, replaceRunner]);

  const startGame = () => {
    if (actionTimer.current) clearTimeout(actionTimer.current);
    actionTimer.current = null;
    savedThisRun.current = false;
    laneRef.current = 1;
    actionRef.current = null;
    setLane(1);
    setPlayerAction(null);
    setQuestion(null);
    setSelectedAnswer(null);
    setShowGreeting(true);
    replaceRunner(createRunnerState());
    setPage("playing");
  };

  const chooseAnswer = (index: number) => {
    if (selectedAnswer !== null || !question) return;
    const correct = index === question.answerIndex;
    setSelectedAnswer(index);
    setAnswerCorrect(correct);
    const resolved = resolveRunnerQuestion(
      runnerRef.current,
      questionMode,
      correct,
    );
    replaceRunner(resolved);
    if (questionMode === "rescue" && !correct) finishMatch(resolved);
  };

  const continueAfterQuestion = () => {
    setQuestion(null);
    setSelectedAnswer(null);
    setAnswerCorrect(null);
    setPage("playing");
  };

  const updatePlayerName = (playerName: string) => {
    setProfile((current) => ({
      ...current,
      playerName: playerName.slice(0, 24),
    }));
  };

  const bestScore = profile.leaderboard[0]?.score ?? 0;
  const shieldActive = runner.elapsedMs < runner.shieldUntilMs;
  const magnetActive = runner.elapsedMs < runner.magnetUntilMs;

  return (
    <ScreenContainer
      edges={["top", "left", "right", "bottom"]}
      style={{ flex: 1, backgroundColor: C.bg }}
      safeAreaClassName="flex-1"
    >
      <StatusBar style="light" />
      {page === "playing" || page === "question" ? (
        <View style={styles.gamePage}>
          <View style={styles.gameHeader}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setPage("home")}
              style={styles.iconButton}
            >
              <Text style={styles.iconButtonText}>‹</Text>
            </TouchableOpacity>
            <View style={styles.scoreStack}>
              <Text style={styles.eyebrow}>جولة تاريخية</Text>
              <Text style={styles.scoreValue}>
                {runner.score.toLocaleString("ar-EG")} نقطة
              </Text>
            </View>
            <View style={styles.clockPill}>
              <Text style={styles.clockText}>
                {formatClock(runner.elapsedMs)}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                musicEnabled ? "كتم الموسيقى" : "تشغيل الموسيقى"
              }
              onPress={() => setMusicEnabled((enabled) => !enabled)}
              style={styles.musicMiniButton}
            >
              <Text style={styles.musicMiniIcon}>
                {musicEnabled ? "♫" : "♪"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.statsRow}>
            <StatPill
              icon="⚽"
              value={runner.coins.toLocaleString("ar-EG")}
              label="كرات"
            />
            <StatPill
              icon="🏃"
              value={Math.floor(runner.distance).toLocaleString("ar-EG")}
              label="مسافة"
            />
            <StatPill icon="🏆" value="+100" label="الكأس" accent />
          </View>

          <View style={styles.fieldFrame}>
            <RunnerField
              items={runner.items}
              lane={lane}
              action={playerAction}
              shieldActive={shieldActive}
              magnetActive={magnetActive}
              onLaneChange={moveLane}
              onAction={performAction}
            />
          </View>

          <View style={styles.powerRow}>
            <PowerStatus icon="🛡️" label="الدرع" active={shieldActive} />
            <PowerStatus icon="🧲" label="المغناطيس" active={magnetActive} />
            <Text style={styles.swipeHint}>اسحب في الملعب للتحرك</Text>
          </View>
          <View style={styles.controlsRow}>
            <ActionButton label="شمال" icon="←" onPress={() => moveLane(-1)} />
            <ActionButton
              label="اقفز"
              icon="↟"
              onPress={() => performAction("jump")}
              primary
            />
            <ActionButton
              label="انزلق"
              icon="↡"
              onPress={() => performAction("slide")}
            />
            <ActionButton label="يمين" icon="→" onPress={() => moveLane(1)} />
          </View>

          {page === "question" && question ? (
            <View style={styles.overlay}>
              <View style={styles.questionCard}>
                <View style={styles.questionTop}>
                  <View
                    style={[
                      styles.questionBadge,
                      questionMode === "rescue" && styles.rescueBadge,
                    ]}
                  >
                    <Text style={styles.questionBadgeText}>
                      {questionMode === "challenge"
                        ? "كأس التحدي · +100"
                        : "فرصة إنقاذ"}
                    </Text>
                  </View>
                  <Text style={styles.questionCount}>
                    تاريخ أولى ثانوي · بكالوريا
                  </Text>
                </View>
                <Text style={styles.questionPrompt}>{question.prompt}</Text>
                <View style={styles.optionsList}>
                  {question.options.map((option, index) => {
                    const isCorrect =
                      selectedAnswer !== null && index === question.answerIndex;
                    const isWrong =
                      selectedAnswer === index && answerCorrect === false;
                    return (
                      <TouchableOpacity
                        key={`${question.id}-${index}`}
                        accessibilityRole="button"
                        disabled={selectedAnswer !== null}
                        onPress={() => chooseAnswer(index)}
                        style={[
                          styles.answerOption,
                          isCorrect && styles.answerCorrect,
                          isWrong && styles.answerWrong,
                        ]}
                      >
                        <View style={styles.answerLetter}>
                          <Text style={styles.answerLetterText}>
                            {["أ", "ب", "ج", "د"][index]}
                          </Text>
                        </View>
                        <Text style={styles.answerText}>{option}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {selectedAnswer !== null ? (
                  <View style={styles.explanationBox}>
                    <Text
                      style={[
                        styles.explanationTitle,
                        answerCorrect ? styles.correctText : styles.wrongText,
                      ]}
                    >
                      {answerCorrect
                        ? "إجابة مظبوطة!"
                        : "الإجابة الصحيحة موضحة بالأخضر"}
                    </Text>
                    <Text style={styles.explanationText}>
                      {question.explanation}
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.questionFootnote}>
                    {questionMode === "rescue"
                      ? "جاوب صح عشان تكمل الجري!"
                      : "جاوب صح تكسب 25 نقطة زيادة."}
                  </Text>
                )}
                {selectedAnswer !== null &&
                !(questionMode === "rescue" && !answerCorrect) ? (
                  <PrimaryButton
                    label="كمّل الجري"
                    onPress={continueAfterQuestion}
                  />
                ) : null}
              </View>
            </View>
          ) : null}
        </View>
      ) : page === "home" ? (
        <ScrollView
          contentContainerStyle={styles.pageScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.homeTop}>
            <View style={styles.brandLockup}>
              <View style={styles.brandMark}>
                <Text style={styles.brandMarkText}>M</Text>
              </View>
              <View>
                <Text style={styles.brand}>Mo7dy</Text>
                <Text style={styles.brandSub}>RUN • THINK • SCORE</Text>
              </View>
            </View>
            <View style={styles.topBest}>
              <Text style={styles.topBestLabel}>أفضل نتيجة</Text>
              <Text style={styles.topBestValue}>
                {bestScore.toLocaleString("ar-EG")}
              </Text>
            </View>
          </View>

          <View style={styles.heroCard}>
            <View pointerEvents="none" style={styles.cartoonArc} />
            <View pointerEvents="none" style={styles.cartoonConfetti} />
            <View pointerEvents="none" style={styles.cartoonOrb}>
              <Text style={styles.cartoonOrbText}>⚽</Text>
            </View>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.cartoonSparkle,
                styles.cartoonSparkleOne,
                {
                  transform: [
                    {
                      translateY: decorationMotion.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, -5],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.cartoonSparkleGold}>✦</Text>
            </Animated.View>
            <Animated.View
              pointerEvents="none"
              style={[
                styles.cartoonSparkle,
                styles.cartoonSparkleTwo,
                {
                  transform: [
                    {
                      translateY: decorationMotion.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, 5],
                      }),
                    },
                  ],
                },
              ]}
            >
              <Text style={styles.cartoonSparkleMint}>✧</Text>
            </Animated.View>
            <View style={styles.heroCopy}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>بكالوريا مصرية · تاريخ</Text>
              </View>
              <Text style={styles.heroTitle}>
                الملعب ملعبك…{"\n"}والتاريخ تحدّيك
              </Text>
              <Text style={styles.heroDescription}>
                اجري بين ٣ حارات، لمّ الكرات الذهبية، وخُد كاس التحدي عشان تثبت
                معلوماتك.
              </Text>
            </View>
            <Image
              source={require("../../assets/images/player.png")}
              resizeMode="contain"
              style={styles.heroPlayer}
            />
            <View style={styles.heroBall}>
              <Text style={styles.heroBallText}>⚽</Text>
            </View>
          </View>

          <View style={styles.nameCard}>
            <View style={styles.nameCardTitleRow}>
              <View>
                <Text style={styles.cardEyebrow}>قبل صافرة البداية</Text>
                <Text style={styles.cardTitle}>مين نجم الملعب؟</Text>
              </View>
              <Text style={styles.nameIcon}>✦</Text>
            </View>
            <TextInput
              accessibilityLabel="اسم اللاعب"
              value={profile.playerName}
              onChangeText={updatePlayerName}
              placeholder="اكتب اسمك هنا"
              placeholderTextColor="#71887A"
              maxLength={24}
              returnKeyType="done"
              style={styles.nameInput}
              textAlign="right"
            />
            <View style={styles.bestStrip}>
              <Text style={styles.bestStripLabel}>
                أعلى نتيجة مسجلة على الجهاز
              </Text>
              <Text style={styles.bestStripValue}>
                {bestScore.toLocaleString("ar-EG")} نقطة
              </Text>
            </View>
          </View>

          <PrimaryButton
            label={loaded ? "يلا نلعب" : "بنجهز الملعب…"}
            icon="⚽"
            onPress={startGame}
            disabled={!loaded}
          />
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setMusicEnabled((enabled) => !enabled)}
            style={styles.musicToggle}
          >
            <Text style={styles.musicToggleIcon}>
              {musicEnabled ? "♫" : "♪"}
            </Text>
            <Text style={styles.musicToggleText}>
              {musicEnabled ? "كتم موسيقى الملعب" : "شغّل موسيقى الملعب"}
            </Text>
            <Text style={styles.musicToggleState}>
              {musicEnabled ? "ON" : "OFF"}
            </Text>
          </TouchableOpacity>
          <View style={styles.secondaryRow}>
            <SecondaryButton
              label="إزاي ألعب؟"
              icon="؟"
              onPress={() => setPage("howto")}
            />
            <SecondaryButton
              label="الترتيب"
              icon="♛"
              onPress={() => setPage("leaderboard")}
            />
          </View>
          <View style={styles.homeFooter}>
            <Text style={styles.footerDot}>●</Text>
            <Text style={styles.footerText}>
              الأسئلة من منهج تاريخ أولى ثانوي
            </Text>
            <Text style={styles.footerDot}>●</Text>
          </View>
        </ScrollView>
      ) : page === "howto" ? (
        <ScrollView
          contentContainerStyle={styles.pageScroll}
          showsVerticalScrollIndicator={false}
        >
          <SubpageHeader title="إزاي تلعب؟" onBack={() => setPage("home")} />
          <View style={styles.infoHero}>
            <Text style={styles.infoHeroIcon}>🏟️</Text>
            <Text style={styles.infoHeroTitle}>ثلاث حارات، تركيز واحد</Text>
            <Text style={styles.infoHeroText}>
              حرّك Mo7dy بين الحارات عشان تجمع وتتفادى، وكل حركة ليها وقتها.
            </Text>
          </View>
          <View style={styles.instructionList}>
            <Instruction
              icon="← →"
              title="غيّر الحارة"
              body="اسحب يمين أو شمال، أو استخدم زري الاتجاهات."
            />
            <Instruction
              icon="↟"
              title="اقفز فوق الحاجز"
              body="اسحب لفوق أو دوس زر اقفز قبل ما الحاجز يوصل لك."
            />
            <Instruction
              icon="↡"
              title="انزلق تحت المدافع"
              body="اسحب لتحت أو دوس زر انزلق عشان تتفادى المدافع."
            />
            <Instruction
              icon="⚽"
              title="اجمع واختبر نفسك"
              body="الكرة الذهبية بـ10 نقاط، والكأس بـ100 ويفتح سؤال تاريخ."
            />
            <Instruction
              icon="🛡️ 🧲"
              title="استفد من القوى"
              body="الدرع يحميك من اصطدام واحد، والمغناطيس يجذب الكرات القريبة."
            />
            <Instruction
              icon="📚"
              title="فرصة الإنقاذ"
              body="بعد أول اصطدام، جاوب سؤال التاريخ صح عشان ترجع تكمل الجولة."
            />
          </View>
          <PrimaryButton label="تمام، العب!" icon="⚽" onPress={startGame} />
        </ScrollView>
      ) : page === "leaderboard" ? (
        <ScrollView
          contentContainerStyle={styles.pageScroll}
          showsVerticalScrollIndicator={false}
        >
          <SubpageHeader title="ترتيب الأبطال" onBack={() => setPage("home")} />
          <View style={styles.leaderHero}>
            <Text style={styles.leaderTrophy}>🏆</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardEyebrow}>أفضل رقم على الجهاز</Text>
              <Text style={styles.leaderBest}>
                {bestScore.toLocaleString("ar-EG")}{" "}
                <Text style={styles.leaderUnit}>نقطة</Text>
              </Text>
            </View>
          </View>
          {profile.leaderboard.length ? (
            <View style={styles.leaderList}>
              {profile.leaderboard.map((record, index) => (
                <View
                  key={record.id}
                  style={[styles.leaderRow, index === 0 && styles.leaderRowTop]}
                >
                  <View
                    style={[
                      styles.rankBadge,
                      index === 0 && styles.rankBadgeTop,
                    ]}
                  >
                    <Text style={styles.rankText}>
                      {index === 0 ? "★" : String(index + 1).padStart(2, "0")}
                    </Text>
                  </View>
                  <View style={styles.leaderNameBlock}>
                    <Text style={styles.leaderName}>{record.name}</Text>
                    <Text style={styles.leaderMeta}>
                      {record.coins.toLocaleString("ar-EG")} كرات ·{" "}
                      {new Date(record.playedAt).toLocaleDateString("ar-EG")}
                    </Text>
                  </View>
                  <Text style={styles.leaderScore}>
                    {record.score.toLocaleString("ar-EG")}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <EmptyState
              icon="🏁"
              title="لسه مفيش نتائج"
              body="العب أول جولة وسجّل اسمك في ترتيب أبطال Mo7dy."
            />
          )}
          <PrimaryButton
            label="ابدأ جولة جديدة"
            icon="⚽"
            onPress={startGame}
          />
        </ScrollView>
      ) : (
        <ScrollView
          contentContainerStyle={styles.pageScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.finishTopLine}>
            <View style={styles.finishMark}>
              <Text style={styles.finishMarkText}>MF</Text>
            </View>
            <Text style={styles.finishKicker}>نهاية الجولة</Text>
          </View>
          <View style={styles.finishHero}>
            <Text style={styles.finishEmoji}>🏁</Text>
            <Text style={styles.finishTitle}>
              جولة جامدة يا {lastRun?.name || "بطل"}!
            </Text>
            <Text style={styles.finishSubtitle}>
              كل جولة بتقوّي لعبك ومعلوماتك.
            </Text>
            <View style={styles.finalScoreBox}>
              <Text style={styles.finalScoreLabel}>نتيجتك النهائية</Text>
              <Text style={styles.finalScore}>
                {(lastRun?.score ?? runner.score).toLocaleString("ar-EG")}
              </Text>
              <Text style={styles.finalScoreUnit}>نقطة</Text>
            </View>
            <View style={styles.finalStats}>
              <FinalStat
                label="كرات ذهبية"
                value={(lastRun?.coins ?? runner.coins).toLocaleString("ar-EG")}
                icon="⚽"
              />
              <FinalStat
                label="المسافة"
                value={`${(lastRun?.distance ?? Math.floor(runner.distance)).toLocaleString("ar-EG")} م`}
                icon="🏃"
              />
              <FinalStat
                label="أفضل نتيجة"
                value={bestScore.toLocaleString("ar-EG")}
                icon="★"
              />
            </View>
          </View>
          <PrimaryButton label="العب تاني" icon="↻" onPress={startGame} />
          <View style={styles.secondaryRow}>
            <SecondaryButton
              label="الترتيب"
              icon="♛"
              onPress={() => setPage("leaderboard")}
            />
            <SecondaryButton
              label="الرئيسية"
              icon="⌂"
              onPress={() => setPage("home")}
            />
          </View>
        </ScrollView>
      )}
      {isPreparing ? (
        <View
          accessibilityLabel="جاري تحضير اللعبة"
          style={styles.loadingOverlay}
        >
          <View pointerEvents="none" style={styles.loadingDecorations}>
            <View style={[styles.loadingBubble, styles.loadingBubbleOne]} />
            <View style={[styles.loadingBubble, styles.loadingBubbleTwo]} />
            <Text style={[styles.loadingStar, styles.loadingStarOne]}>✦</Text>
            <Text style={[styles.loadingStar, styles.loadingStarTwo]}>✧</Text>
          </View>
          <View style={styles.loadingCenter}>
            <View style={styles.loadingBadge}>
              <Text style={styles.loadingBadgeText}>⚽</Text>
            </View>
            <Text style={styles.loadingBrand}>Mo7dy</Text>
            <Text style={styles.loadingTitle}>بنجهّز الملعب!</Text>
            <Text style={styles.loadingSubtitle}>
              بنرتّب الكرات والأسئلة… استعد للجري
            </Text>
          </View>
          <View
            accessibilityLabel={`تقدم التحضير ${loadingPercent} بالمئة`}
            style={styles.loadingDock}
          >
            <View style={styles.loadingProgressHead}>
              <Text style={styles.loadingProgressCaption}>تحميل الملعب</Text>
              <Text style={styles.loadingPercent}>
                {loadingPercent.toLocaleString("ar-EG")}٪
              </Text>
            </View>
            <View style={styles.loadingTrack}>
              <Animated.View
                style={[
                  styles.loadingFill,
                  {
                    width: loadingProgress.interpolate({
                      inputRange: [0, 100],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              />
            </View>
            <Text style={styles.loadingFootnote}>لحظات ونبدأ اللعب</Text>
          </View>
        </View>
      ) : null}
      {showGreeting && (page === "home" || page === "playing") ? (
        <View style={styles.greetingBanner}>
          <Text style={styles.greetingText}>
            روح ذاكر يلا يا علق وسيبك من اللعبة
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="إغلاق رسالة التنبيه"
            onPress={() => setShowGreeting(false)}
            style={styles.greetingClose}
          >
            <Text style={styles.greetingCloseText}>×</Text>
          </TouchableOpacity>
        </View>
      ) : null}
    </ScreenContainer>
  );
}

function StatPill({
  icon,
  value,
  label,
  accent = false,
}: {
  icon: string;
  value: string;
  label: string;
  accent?: boolean;
}) {
  return (
    <View style={[styles.statPill, accent && styles.statPillAccent]}>
      <Text style={styles.statIcon}>{icon}</Text>
      <View style={styles.statTextGroup}>
        <Text style={[styles.statValue, accent && styles.statValueAccent]}>
          {value}
        </Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    </View>
  );
}

function PowerStatus({
  icon,
  label,
  active,
}: {
  icon: string;
  label: string;
  active: boolean;
}) {
  return (
    <View style={[styles.powerBadge, active && styles.powerBadgeActive]}>
      <Text style={styles.powerIcon}>{icon}</Text>
      <Text style={[styles.powerText, active && styles.powerTextActive]}>
        {active ? `${label} شغال` : label}
      </Text>
    </View>
  );
}

function ActionButton({
  label,
  icon,
  onPress,
  primary = false,
}: {
  label: string;
  icon: string;
  onPress: () => void;
  primary?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      style={[styles.actionButton, primary && styles.actionButtonPrimary]}
    >
      <Text style={[styles.actionIcon, primary && styles.actionIconPrimary]}>
        {icon}
      </Text>
      <Text style={[styles.actionLabel, primary && styles.actionLabelPrimary]}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function PrimaryButton({
  label,
  onPress,
  icon,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  icon?: string;
  disabled?: boolean;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.primaryButton, disabled && styles.buttonDisabled]}
    >
      {icon ? <Text style={styles.primaryIcon}>{icon}</Text> : null}
      <Text style={styles.primaryButtonText}>{label}</Text>
      <Text style={styles.primaryArrow}>‹</Text>
    </TouchableOpacity>
  );
}

function SecondaryButton({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      accessibilityRole="button"
      onPress={onPress}
      style={styles.secondaryButton}
    >
      <Text style={styles.secondaryIcon}>{icon}</Text>
      <Text style={styles.secondaryText}>{label}</Text>
    </TouchableOpacity>
  );
}

function SubpageHeader({
  title,
  onBack,
}: {
  title: string;
  onBack: () => void;
}) {
  return (
    <View style={styles.subpageHeader}>
      <TouchableOpacity
        accessibilityRole="button"
        onPress={onBack}
        style={styles.iconButton}
      >
        <Text style={styles.iconButtonText}>‹</Text>
      </TouchableOpacity>
      <Text style={styles.subpageTitle}>{title}</Text>
      <View style={styles.headerSpacer} />
    </View>
  );
}

function Instruction({
  icon,
  title,
  body,
}: {
  icon: string;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.instructionRow}>
      <View style={styles.instructionIconBox}>
        <Text style={styles.instructionIcon}>{icon}</Text>
      </View>
      <View style={styles.instructionCopy}>
        <Text style={styles.instructionTitle}>{title}</Text>
        <Text style={styles.instructionBody}>{body}</Text>
      </View>
    </View>
  );
}

function EmptyState({
  icon,
  title,
  body,
}: {
  icon: string;
  title: string;
  body: string;
}) {
  return (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>{icon}</Text>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
    </View>
  );
}

function FinalStat({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: string;
}) {
  return (
    <View style={styles.finalStat}>
      <Text style={styles.finalStatIcon}>{icon}</Text>
      <Text style={styles.finalStatValue}>{value}</Text>
      <Text style={styles.finalStatLabel}>{label}</Text>
    </View>
  );
}

const styles = {
  greetingBanner: {
    position: "absolute" as const,
    top: 8,
    left: 14,
    right: 14,
    zIndex: 30,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 8,
    paddingHorizontal: 13,
    paddingVertical: 10,
    backgroundColor: "#422A1D",
    borderWidth: 1,
    borderColor: "#A66A36",
    borderRadius: 15,
  },
  greetingText: {
    flex: 1,
    color: "#FFE5B8",
    fontSize: 12,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  greetingClose: {
    width: 26,
    height: 26,
    borderRadius: 9,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#FFFFFF20",
  },
  greetingCloseText: { color: C.white, fontSize: 20, lineHeight: 22 },
  musicToggle: {
    minHeight: 40,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 9,
    backgroundColor: C.panel,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
  musicToggleIcon: { color: C.gold, fontSize: 18, fontWeight: "900" as const },
  musicToggleText: { color: C.white, fontSize: 11, fontWeight: "800" as const },
  musicToggleState: { color: C.mint, fontSize: 9, fontWeight: "900" as const },
  musicMiniButton: {
    width: 38,
    height: 38,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: C.panel,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.line,
  },
  musicMiniIcon: { color: C.gold, fontSize: 18, fontWeight: "900" as const },
  pageScroll: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 15,
    paddingBottom: 32,
    gap: 17,
  },
  homeTop: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 3,
  },
  brandLockup: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 11,
  },
  brandMark: {
    width: 46,
    height: 46,
    borderRadius: 17,
    backgroundColor: "#E8C963",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    transform: [{ rotate: "-6deg" }],
  },
  brandMarkText: {
    color: C.bg,
    fontSize: 23,
    fontWeight: "900" as const,
    transform: [{ rotate: "6deg" }],
  },
  brand: {
    color: C.white,
    fontSize: 24,
    fontWeight: "900" as const,
    letterSpacing: 0.2,
  },
  brandSub: {
    color: C.muted,
    fontSize: 8,
    fontWeight: "800" as const,
    letterSpacing: 2,
  },
  topBest: {
    alignItems: "flex-end" as const,
    backgroundColor: C.panel,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: C.line,
  },
  topBestLabel: { color: C.muted, fontSize: 9 },
  topBestValue: {
    color: C.gold,
    fontSize: 17,
    fontWeight: "900" as const,
    marginTop: 1,
  },
  heroCard: {
    minHeight: 202,
    backgroundColor: "#143A2C",
    borderRadius: 25,
    borderWidth: 1,
    borderColor: "#367052",
    padding: 17,
    overflow: "hidden" as const,
    justifyContent: "center" as const,
  },
  heroCopy: { width: "70%" as const, zIndex: 2 },
  tag: {
    alignSelf: "flex-start" as const,
    borderRadius: 20,
    backgroundColor: "#234F3D",
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 11,
  },
  tagText: { color: C.mint, fontSize: 10, fontWeight: "800" as const },
  heroTitle: {
    color: C.white,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  heroDescription: {
    color: "#C7D6C9",
    fontSize: 11,
    lineHeight: 18,
    marginTop: 8,
    textAlign: "right" as const,
    maxWidth: 236,
  },
  heroPlayer: {
    position: "absolute" as const,
    width: 137,
    height: 179,
    right: -3,
    bottom: -13,
    zIndex: 1,
  },
  heroBall: {
    position: "absolute" as const,
    right: 111,
    top: 14,
    width: 35,
    height: 35,
    borderRadius: 18,
    backgroundColor: "#F1CB6733",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  heroBallText: { fontSize: 19 },
  cartoonArc: {
    position: "absolute" as const,
    width: 132,
    height: 132,
    right: 79,
    top: -78,
    borderRadius: 70,
    borderWidth: 5,
    borderColor: "#F1CB6760",
    borderBottomColor: "transparent",
    borderLeftColor: "transparent",
    transform: [{ rotate: "-18deg" }],
  },
  cartoonConfetti: {
    position: "absolute" as const,
    width: 13,
    height: 13,
    left: 18,
    bottom: 15,
    borderRadius: 5,
    backgroundColor: "#EF7777",
    opacity: 0.75,
    transform: [{ rotate: "24deg" }],
  },
  cartoonOrb: {
    position: "absolute" as const,
    right: 142,
    top: 49,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#EF777750",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  cartoonOrbText: { fontSize: 15 },
  cartoonSparkle: { position: "absolute" as const, zIndex: 1 },
  cartoonSparkleOne: { left: 19, top: 13 },
  cartoonSparkleTwo: { right: 113, bottom: 24 },
  cartoonSparkleGold: {
    color: "#F1CB67",
    fontSize: 22,
    fontWeight: "900" as const,
  },
  cartoonSparkleMint: {
    color: "#78D3A3",
    fontSize: 20,
    fontWeight: "900" as const,
  },
  loadingOverlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 20,
    backgroundColor: C.bg,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    paddingHorizontal: 26,
    overflow: "hidden" as const,
  },
  loadingDecorations: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  loadingBubble: {
    position: "absolute" as const,
    borderRadius: 100,
    borderWidth: 2,
    opacity: 0.34,
  },
  loadingBubbleOne: {
    width: 150,
    height: 150,
    top: 82,
    left: -76,
    borderColor: "#78D3A3",
  },
  loadingBubbleTwo: {
    width: 200,
    height: 200,
    right: -116,
    bottom: 105,
    borderColor: "#F1CB67",
  },
  loadingStar: { position: "absolute" as const, fontWeight: "900" as const },
  loadingStarOne: {
    top: "24%" as const,
    right: "14%" as const,
    color: C.gold,
    fontSize: 27,
  },
  loadingStarTwo: {
    bottom: "27%" as const,
    left: "13%" as const,
    color: C.mint,
    fontSize: 23,
  },
  loadingCenter: { alignItems: "center" as const, marginTop: -26 },
  loadingBadge: {
    width: 88,
    height: 88,
    borderRadius: 30,
    backgroundColor: "#E8C963",
    borderWidth: 5,
    borderColor: "#FFECA8",
    alignItems: "center" as const,
    justifyContent: "center" as const,
    transform: [{ rotate: "-8deg" }],
  },
  loadingBadgeText: { fontSize: 43 },
  loadingBrand: {
    color: C.white,
    fontSize: 30,
    fontWeight: "900" as const,
    marginTop: 15,
  },
  loadingTitle: {
    color: C.gold,
    fontSize: 23,
    fontWeight: "900" as const,
    marginTop: 20,
  },
  loadingSubtitle: {
    color: C.muted,
    fontSize: 12,
    textAlign: "center" as const,
    marginTop: 8,
  },
  loadingDock: {
    position: "absolute" as const,
    left: 25,
    right: 25,
    bottom: 37,
    padding: 15,
    borderRadius: 19,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  loadingProgressHead: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    marginBottom: 10,
  },
  loadingProgressCaption: {
    color: C.white,
    fontSize: 12,
    fontWeight: "800" as const,
  },
  loadingPercent: { color: C.gold, fontSize: 13, fontWeight: "900" as const },
  loadingTrack: {
    height: 12,
    borderRadius: 10,
    backgroundColor: "#06130F",
    overflow: "hidden" as const,
    borderWidth: 1,
    borderColor: "#35614B",
  },
  loadingFill: {
    height: "100%" as const,
    borderRadius: 10,
    backgroundColor: C.mint,
  },
  loadingFootnote: {
    color: C.muted,
    fontSize: 9,
    textAlign: "center" as const,
    marginTop: 8,
  },
  nameCard: {
    backgroundColor: C.panel,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: C.line,
    padding: 15,
    gap: 12,
  },
  nameCardTitleRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
  },
  cardEyebrow: {
    color: C.muted,
    fontSize: 10,
    fontWeight: "700" as const,
    textAlign: "right" as const,
  },
  cardTitle: {
    color: C.white,
    fontSize: 17,
    fontWeight: "900" as const,
    marginTop: 3,
    textAlign: "right" as const,
  },
  nameIcon: { color: C.gold, fontSize: 21 },
  nameInput: {
    backgroundColor: "#091A14",
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 13,
    color: C.white,
    paddingHorizontal: 13,
    paddingVertical: 11,
    fontSize: 14,
  },
  bestStrip: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 10,
  },
  bestStripLabel: { color: C.muted, fontSize: 10 },
  bestStripValue: { color: C.gold, fontSize: 12, fontWeight: "900" as const },
  primaryButton: {
    minHeight: 54,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 10,
    backgroundColor: C.gold,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 13,
    shadowColor: "#000",
    shadowOpacity: 0.16,
    shadowRadius: 12,
    elevation: 3,
  },
  buttonDisabled: { opacity: 0.55 },
  primaryButtonText: {
    color: "#13241B",
    fontSize: 15,
    fontWeight: "900" as const,
    textAlign: "center" as const,
  },
  primaryIcon: { fontSize: 18 },
  primaryArrow: {
    position: "absolute" as const,
    left: 16,
    color: "#13241B",
    fontSize: 24,
    fontWeight: "800" as const,
  },
  secondaryRow: { flexDirection: "row" as const, gap: 11 },
  secondaryButton: {
    flex: 1,
    minHeight: 48,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    backgroundColor: C.panel,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.line,
  },
  secondaryIcon: { color: C.gold, fontSize: 17, fontWeight: "900" as const },
  secondaryText: { color: C.white, fontSize: 12, fontWeight: "800" as const },
  homeFooter: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 8,
    paddingTop: 2,
  },
  footerDot: { color: C.mint, fontSize: 6 },
  footerText: { color: C.muted, fontSize: 10 },
  gamePage: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 7,
    paddingBottom: 10,
    gap: 9,
    backgroundColor: C.bg,
  },
  gameHeader: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    alignItems: "center" as const,
    minHeight: 45,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: C.panel,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
  iconButtonText: {
    color: C.white,
    fontSize: 27,
    lineHeight: 29,
    fontWeight: "600" as const,
  },
  scoreStack: { flex: 1, alignItems: "center" as const },
  eyebrow: { color: C.muted, fontSize: 9 },
  scoreValue: {
    color: C.gold,
    fontSize: 19,
    fontWeight: "900" as const,
    marginTop: 1,
  },
  clockPill: {
    backgroundColor: "#1A3529",
    borderWidth: 1,
    borderColor: "#386448",
    borderRadius: 12,
    minWidth: 64,
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: "center" as const,
  },
  clockText: {
    color: C.white,
    fontSize: 12,
    fontWeight: "800" as const,
    fontVariant: ["tabular-nums"] as const,
  },
  statsRow: { flexDirection: "row" as const, gap: 7 },
  statPill: {
    flex: 1,
    minHeight: 43,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 6,
    backgroundColor: C.panel,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 5,
  },
  statPillAccent: { borderColor: "#705C2C", backgroundColor: "#312B1B" },
  statIcon: { fontSize: 15 },
  statTextGroup: { alignItems: "flex-end" as const },
  statValue: { color: C.white, fontSize: 11, fontWeight: "900" as const },
  statValueAccent: { color: C.gold },
  statLabel: { color: C.muted, fontSize: 8, marginTop: 1 },
  fieldFrame: { flex: 1, minHeight: 310 },
  powerRow: {
    minHeight: 28,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 6,
  },
  powerBadge: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
  },
  powerBadgeActive: { backgroundColor: "#173F46", borderColor: "#3C9BAC" },
  powerIcon: { fontSize: 12 },
  powerText: { color: C.muted, fontSize: 9, fontWeight: "700" as const },
  powerTextActive: { color: "#9FE6F1" },
  swipeHint: {
    flex: 1,
    color: C.muted,
    fontSize: 9,
    textAlign: "right" as const,
  },
  controlsRow: {
    flexDirection: "row" as const,
    justifyContent: "space-between" as const,
    gap: 7,
  },
  actionButton: {
    flex: 1,
    minHeight: 54,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    gap: 1,
    backgroundColor: C.panel,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.line,
  },
  actionButtonPrimary: { backgroundColor: "#263A2B", borderColor: "#B39446" },
  actionIcon: {
    color: C.white,
    fontSize: 19,
    fontWeight: "900" as const,
    lineHeight: 22,
  },
  actionIconPrimary: { color: C.gold },
  actionLabel: { color: C.muted, fontSize: 9, fontWeight: "800" as const },
  actionLabelPrimary: { color: C.gold },
  overlay: {
    position: "absolute" as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 10,
    backgroundColor: "#04100DEB",
    justifyContent: "center" as const,
    paddingHorizontal: 16,
    paddingVertical: 22,
  },
  questionCard: {
    width: "100%" as const,
    backgroundColor: "#122920",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#557851",
    padding: 18,
    gap: 13,
  },
  questionTop: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    flexWrap: "wrap" as const,
    gap: 7,
  },
  questionBadge: {
    backgroundColor: "#403921",
    borderRadius: 11,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  rescueBadge: { backgroundColor: "#44292C" },
  questionBadgeText: {
    color: C.gold,
    fontSize: 10,
    fontWeight: "900" as const,
  },
  questionCount: { color: C.muted, fontSize: 9 },
  questionPrompt: {
    color: C.white,
    fontSize: 18,
    lineHeight: 28,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  optionsList: { gap: 8 },
  answerOption: {
    minHeight: 47,
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    backgroundColor: "#0B1D16",
    borderRadius: 13,
    borderWidth: 1,
    borderColor: C.line,
  },
  answerCorrect: { backgroundColor: "#153D2A", borderColor: "#60BD7E" },
  answerWrong: { backgroundColor: "#46282A", borderColor: "#D66F6F" },
  answerLetter: {
    width: 27,
    height: 27,
    borderRadius: 10,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#244936",
  },
  answerLetterText: { color: C.gold, fontSize: 12, fontWeight: "900" as const },
  answerText: {
    flex: 1,
    color: C.white,
    textAlign: "right" as const,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "700" as const,
  },
  explanationBox: {
    backgroundColor: "#0B1E16",
    borderRadius: 13,
    padding: 11,
    gap: 5,
  },
  explanationTitle: {
    fontSize: 12,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  correctText: { color: C.mint },
  wrongText: { color: "#FFA2A2" },
  explanationText: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 17,
    textAlign: "right" as const,
  },
  questionFootnote: {
    color: C.muted,
    textAlign: "center" as const,
    fontSize: 11,
  },
  subpageHeader: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    justifyContent: "space-between" as const,
    marginBottom: 3,
  },
  subpageTitle: {
    flex: 1,
    color: C.white,
    fontSize: 20,
    fontWeight: "900" as const,
    textAlign: "center" as const,
  },
  headerSpacer: { width: 40 },
  infoHero: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#153A2D",
    borderRadius: 24,
    padding: 21,
    gap: 8,
    borderWidth: 1,
    borderColor: "#35644A",
  },
  infoHeroIcon: { fontSize: 43 },
  infoHeroTitle: {
    color: C.white,
    fontSize: 18,
    fontWeight: "900" as const,
    textAlign: "center" as const,
  },
  infoHeroText: {
    color: C.muted,
    fontSize: 12,
    lineHeight: 19,
    textAlign: "center" as const,
  },
  instructionList: { gap: 9 },
  instructionRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 12,
    backgroundColor: C.panel,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 17,
    padding: 12,
  },
  instructionIconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#1A3C2D",
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  instructionIcon: { color: C.gold, fontSize: 17, fontWeight: "900" as const },
  instructionCopy: { flex: 1, gap: 3 },
  instructionTitle: {
    color: C.white,
    fontSize: 12,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  instructionBody: {
    color: C.muted,
    fontSize: 10,
    lineHeight: 16,
    textAlign: "right" as const,
  },
  leaderHero: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 15,
    backgroundColor: "#332C1D",
    borderRadius: 22,
    padding: 17,
    borderWidth: 1,
    borderColor: "#6D5B32",
  },
  leaderTrophy: { fontSize: 38 },
  leaderBest: {
    color: C.gold,
    fontSize: 27,
    fontWeight: "900" as const,
    marginTop: 3,
    textAlign: "right" as const,
  },
  leaderUnit: { color: C.white, fontSize: 12 },
  leaderList: { gap: 8 },
  leaderRow: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    backgroundColor: C.panel,
    borderRadius: 15,
    padding: 12,
    borderWidth: 1,
    borderColor: C.line,
  },
  leaderRowTop: { borderColor: "#806D3A", backgroundColor: "#242A1D" },
  rankBadge: {
    width: 35,
    height: 35,
    borderRadius: 13,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#21392C",
  },
  rankBadgeTop: { backgroundColor: "#594921" },
  rankText: { color: C.gold, fontSize: 12, fontWeight: "900" as const },
  leaderNameBlock: { flex: 1 },
  leaderName: {
    color: C.white,
    fontSize: 12,
    fontWeight: "900" as const,
    textAlign: "right" as const,
  },
  leaderMeta: {
    color: C.muted,
    fontSize: 9,
    marginTop: 3,
    textAlign: "right" as const,
  },
  leaderScore: { color: C.gold, fontSize: 15, fontWeight: "900" as const },
  emptyState: {
    alignItems: "center" as const,
    justifyContent: "center" as const,
    padding: 31,
    backgroundColor: C.panel,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.line,
    gap: 7,
  },
  emptyIcon: { fontSize: 40 },
  emptyTitle: { color: C.white, fontSize: 16, fontWeight: "900" as const },
  emptyBody: {
    color: C.muted,
    fontSize: 11,
    lineHeight: 18,
    textAlign: "center" as const,
  },
  finishTopLine: {
    flexDirection: "row" as const,
    alignItems: "center" as const,
    gap: 10,
    paddingBottom: 2,
  },
  finishMark: {
    width: 39,
    height: 39,
    borderRadius: 14,
    backgroundColor: C.gold,
    alignItems: "center" as const,
    justifyContent: "center" as const,
  },
  finishMarkText: { color: C.bg, fontSize: 12, fontWeight: "900" as const },
  finishKicker: { color: C.muted, fontSize: 11, fontWeight: "800" as const },
  finishHero: {
    flex: 1,
    minHeight: 340,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#123328",
    borderRadius: 26,
    padding: 19,
    borderWidth: 1,
    borderColor: "#36634B",
    gap: 10,
  },
  finishEmoji: { fontSize: 44 },
  finishTitle: {
    color: C.white,
    fontSize: 21,
    lineHeight: 29,
    fontWeight: "900" as const,
    textAlign: "center" as const,
  },
  finishSubtitle: {
    color: C.muted,
    fontSize: 11,
    textAlign: "center" as const,
  },
  finalScoreBox: {
    minWidth: 165,
    alignItems: "center" as const,
    justifyContent: "center" as const,
    backgroundColor: "#0B2118",
    paddingHorizontal: 25,
    paddingVertical: 13,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#6A5A32",
    marginVertical: 3,
  },
  finalScoreLabel: { color: C.muted, fontSize: 10 },
  finalScore: {
    color: C.gold,
    fontSize: 43,
    fontWeight: "900" as const,
    lineHeight: 50,
  },
  finalScoreUnit: { color: C.white, fontSize: 10, fontWeight: "700" as const },
  finalStats: {
    flexDirection: "row" as const,
    alignSelf: "stretch" as const,
    justifyContent: "space-around" as const,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: C.line,
  },
  finalStat: { alignItems: "center" as const, gap: 3, minWidth: 72 },
  finalStatIcon: { fontSize: 15 },
  finalStatValue: { color: C.white, fontSize: 13, fontWeight: "900" as const },
  finalStatLabel: { color: C.muted, fontSize: 9, textAlign: "center" as const },
};
