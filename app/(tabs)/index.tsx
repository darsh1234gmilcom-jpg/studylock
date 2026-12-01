import { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Switch, Text, TextInput, TouchableOpacity, View } from "react-native";
import { ScreenContainer } from "@/components/screen-container";
import AsyncStorage from "@react-native-async-storage/async-storage";

const C = { bg: "#101827", panel: "#1B2A3D", gold: "#E0B454", text: "#F6F1E7", muted: "#AAB7C8", green: "#78C7A5", line: "#30445B" };
type Task = { id: string; title: string; detail: string; done: boolean };
const initialTasks: Task[] = [
  { id: "1", title: "مراجعة درس اليوم", detail: "25 دقيقة · مادة أساسية", done: false },
  { id: "2", title: "حل 10 مسائل", detail: "رياضيات", done: false },
  { id: "3", title: "تلخيص صفحة", detail: "مراجعة سريعة", done: true },
];

export default function HomeScreen() {
  const [tasks, setTasks] = useState(initialTasks);
  const [loaded, setLoaded] = useState(false);
  const [settingsLoaded, setSettingsLoaded] = useState(false);
  const [focus, setFocus] = useState(false);
  const [loudAlerts, setLoudAlerts] = useState(true);
  const [minutes, setMinutes] = useState(25);
  const [examDate, setExamDate] = useState(() => { const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10); });
  const finished = tasks.filter((t) => t.done).length;
  const parsedExamDate = /^\d{4}-\d{2}-\d{2}$/.test(examDate) ? new Date(`${examDate}T23:59:59`) : null;
  const examDays = parsedExamDate && !Number.isNaN(parsedExamDate.getTime()) ? Math.max(0, Math.ceil((parsedExamDate.getTime() - Date.now()) / 86400000)) : null;

  useEffect(() => {
    AsyncStorage.getItem("mo7dy.progress.v1")
      .then((raw) => {
        if (!raw) return;
        const saved: unknown = JSON.parse(raw);
        if (Array.isArray(saved) && saved.every((item) => item && typeof item.id === "string" && typeof item.title === "string" && typeof item.detail === "string" && typeof item.done === "boolean")) setTasks(saved);
      })
      .catch(() => Alert.alert("تعذّر تحميل المهام المحفوظة", "سيتم استخدام المهام الافتراضية."))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    AsyncStorage.getItem("mo7dy.settings.v1")
      .then((raw) => {
        if (!raw) return;
        const saved: unknown = JSON.parse(raw);
        if (saved && typeof saved === "object") {
          const settings = saved as { examDate?: unknown; loudAlerts?: unknown };
          if (typeof settings.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(settings.examDate)) setExamDate(settings.examDate);
          if (typeof settings.loudAlerts === "boolean") setLoudAlerts(settings.loudAlerts);
        }
      })
      .catch(() => Alert.alert("تعذّر تحميل الإعدادات", "سيُستخدم تاريخ الامتحان وخيار التنبيه الافتراضيان."))
      .finally(() => setSettingsLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem("mo7dy.progress.v1", JSON.stringify(tasks)).catch(() => Alert.alert("تعذّر حفظ التقدم", "تحقق من مساحة التخزين المتاحة."));
  }, [tasks, loaded]);

  useEffect(() => {
    if (!settingsLoaded) return;
    AsyncStorage.setItem("mo7dy.settings.v1", JSON.stringify({ examDate, loudAlerts }))
      .catch(() => Alert.alert("تعذّر حفظ الإعدادات", "تحقق من مساحة التخزين المتاحة."));
  }, [examDate, loudAlerts, settingsLoaded]);

  useEffect(() => {
    if (!focus || minutes <= 0) return;
    const timer = setTimeout(() => setMinutes((v) => Math.max(0, v - 1)), 60000);
    return () => clearTimeout(timer);
  }, [focus, minutes]);

  const toggleTask = (id: string) => setTasks((items) => items.map((t) => t.id === id ? { ...t, done: !t.done } : t));
  const finishFocus = () => Alert.alert("إثبات المذاكرة", "التقاط صورة الكاميرا سيُضاف بعد ربط صلاحيات الكاميرا. هل تسجّل إنجاز الجلسة تجريبيًا؟", [
    { text: "إلغاء", style: "cancel" },
    { text: "تسجيل الإنجاز", onPress: () => { setFocus(false); setMinutes(25); Alert.alert("أحسنت!", "تم إنهاء جلسة التركيز."); } },
  ]);

  return <ScreenContainer style={s.screen}><ScrollView contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
    <View style={s.top}><View><Text style={s.brand}>Mo7dy</Text><Text style={s.muted}>رفيقك للتركيز والإنجاز</Text></View><View style={s.avatar}><Text style={s.gold}>م</Text></View></View>
    <View><Text style={s.green}>الثلاثاء · خطوتك الجاية تبدأ الآن</Text><Text style={s.heading}>جاهز تذاكر؟</Text><Text style={s.muted}>كل جلسة صغيرة بتقرّبك من هدفك.</Text></View>
    <View style={s.card}><View style={s.row}><Text style={s.muted}>الجلسة القادمة</Text><Text style={s.badge}>اليوم</Text></View><Text style={s.time}>04:30 <Text style={s.goldSmall}>مساءً</Text></Text><Text style={s.muted}>مراجعة الدرس · مدة الجلسة 25 دقيقة</Text><TouchableOpacity style={[s.row, s.reminder]} onPress={() => Alert.alert("التنبيهات الصوتية", "اسمح بالإشعارات من إعدادات أندرويد. مستوى الصوت ونمط التنبيه يتحكم بهما الهاتف.")}><Text style={s.gold}>◖))</Text><Text style={s.reminderText}>تنبيه صوتي قبل الموعد بـ 10 دقائق</Text><Text style={s.muted}>‹</Text></TouchableOpacity></View>
    <View style={s.stats}><MiniStat value={`${finished}/${tasks.length}`} label="مهام منجزة"/><MiniStat value="25 د" label="هدف اليوم"/><MiniStat value="0" label="جلسات اليوم"/></View>
    <View style={s.exam}><View style={s.row}><View><Text style={s.muted}>العد التنازلي للامتحان</Text><Text style={s.examDays}>{examDays === null ? "—" : examDays} <Text style={s.examUnit}>يوم متبقّي</Text></Text></View><Text style={s.gold}>◷</Text></View><Text style={s.muted}>أدخل التاريخ بصيغة سنة-شهر-يوم</Text><TextInput accessibilityLabel="تاريخ الامتحان" value={examDate} onChangeText={setExamDate} placeholder="2026-12-31" placeholderTextColor={C.muted} style={s.input} keyboardType="numbers-and-punctuation"/></View>
    <View style={s.row}><Text style={s.section}>مهام النهارده</Text><Text style={s.green}>{finished} من {tasks.length}</Text></View>
    <View style={s.gap}>{tasks.map((t) => <TouchableOpacity key={t.id} style={s.task} onPress={() => toggleTask(t.id)}><View style={[s.check, t.done && s.checked]}>{t.done && <Text style={s.checkText}>✓</Text>}</View><View style={{ flex: 1 }}><Text style={[s.taskTitle, t.done && s.done]}>{t.title}</Text><Text style={s.mutedSmall}>{t.detail}</Text></View><Text style={s.muted}>›</Text></TouchableOpacity>)}</View>
    <View style={s.weekly}><View style={s.row}><View><Text style={s.muted}>مراجعتك الأسبوعية</Text><Text style={s.weekTitle}>أسبوعك في لمحة</Text></View><Text style={s.green}>✦</Text></View><Text style={s.muted}>ملخص المهام الظاهرة في قائمتك وخطوة مقترحة للأسبوع القادم.</Text><View style={s.weekStats}><WeekStat value={String(finished)} label="مكتملة"/><View style={s.divider}/><WeekStat value={String(tasks.length - finished)} label="متبقية"/><View style={s.divider}/><WeekStat value={finished ? "جيد" : "ابدأ"} label="تقدمك"/></View><Text style={s.tip}>{finished ? "استمر على نفس الإيقاع، وحدد وقتًا لمراجعة المهام المتبقية." : "ابدأ بمهمة قصيرة اليوم وسجّل إنجازك لتتابع تقدمك."}</Text></View>
    <View style={s.focus}><View style={s.row}><View><Text style={s.muted}>وضع التركيز</Text><Text style={s.taskTitle}>{focus ? "أنت في الجلسة الآن" : "جلسة واحدة تصنع فرقًا"}</Text></View><Text style={s.timeSmall}>{focus ? `${String(Math.floor(minutes / 60)).padStart(2,"0")}:${String(minutes % 60).padStart(2,"0")}` : "25:00"}</Text></View><Text style={s.muted}>التطبيق لا يقفل الهاتف بالكامل ولا يتجاوز شاشة القفل.</Text><TouchableOpacity style={s.button} onPress={() => focus ? finishFocus() : (setMinutes(25), setFocus(true))}><Text style={s.buttonText}>{focus ? "إنهاء الجلسة وإثبات المذاكرة" : "ابدأ جلسة تركيز 25 دقيقة   ›"}</Text></TouchableOpacity></View>
    <View style={s.setting}><View><Text style={s.taskTitle}>التنبيهات الصوتية</Text><Text style={s.mutedSmall}>قبل موعد الجلسة التالية</Text></View><Switch value={loudAlerts} onValueChange={setLoudAlerts} trackColor={{ false: C.line, true: "#547A70" }} thumbColor={loudAlerts ? C.green : C.muted}/></View>
    <Text style={s.foot}>التذكيرات تحتاج إذن الإشعارات. اضبط صوتها من إعدادات الهاتف؛ لا يمكن للتطبيق فرض مستوى الصوت أو تجاوز شاشة القفل.</Text>
  </ScrollView></ScreenContainer>;
}
function MiniStat({ value, label }: { value: string; label: string }) { return <View style={s.stat}><Text style={s.statNum}>{value}</Text><Text style={s.statLabel}>{label}</Text></View>; }
function WeekStat({ value, label }: { value: string; label: string }) { return <View style={s.weekStat}><Text style={s.weekVal}>{value}</Text><Text style={s.mutedSmall}>{label}</Text></View>; }
const s = StyleSheet.create({
  screen:{flex:1,backgroundColor:C.bg},content:{padding:20,paddingBottom:40,gap:18},top:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},brand:{color:C.gold,fontSize:27,fontWeight:"900"},avatar:{width:42,height:42,borderRadius:15,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,alignItems:"center",justifyContent:"center"},gold:{color:C.gold,fontSize:19,fontWeight:"800"},goldSmall:{color:C.gold,fontSize:15},muted:{color:C.muted,fontSize:13,lineHeight:20},mutedSmall:{color:C.muted,fontSize:11},green:{color:C.green,fontSize:12,fontWeight:"700"},heading:{color:C.text,fontSize:28,fontWeight:"800"},card:{backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:22,padding:18,gap:8},row:{flexDirection:"row",justifyContent:"space-between",alignItems:"center"},badge:{color:C.green,backgroundColor:"#203B3B",borderRadius:15,overflow:"hidden",paddingHorizontal:11,paddingVertical:5,fontSize:11},time:{color:C.text,fontSize:33,fontWeight:"800"},reminder:{borderTopWidth:1,borderTopColor:C.line,paddingTop:12,marginTop:6,gap:10},reminderText:{color:C.text,fontSize:12,flex:1},stats:{flexDirection:"row",gap:9},stat:{flex:1,backgroundColor:C.panel,borderRadius:16,paddingVertical:12,alignItems:"center",borderWidth:1,borderColor:C.line},statNum:{color:C.gold,fontSize:19,fontWeight:"800"},statLabel:{color:C.muted,fontSize:10,marginTop:4},exam:{backgroundColor:"#282B3D",borderRadius:20,padding:17,gap:10,borderColor:"#51506C",borderWidth:1},examDays:{color:C.gold,fontSize:26,fontWeight:"900",marginTop:3},examUnit:{color:C.text,fontSize:13,fontWeight:"600"},input:{color:C.text,backgroundColor:C.bg,borderWidth:1,borderColor:C.line,borderRadius:12,paddingHorizontal:12,paddingVertical:10,fontSize:14,textAlign:"left"},section:{color:C.text,fontSize:17,fontWeight:"800"},gap:{gap:8},task:{flexDirection:"row",alignItems:"center",gap:11,borderRadius:16,backgroundColor:C.panel,borderWidth:1,borderColor:C.line,padding:13},check:{width:23,height:23,borderRadius:8,borderColor:"#587087",borderWidth:1.5,alignItems:"center",justifyContent:"center"},checked:{backgroundColor:C.green,borderColor:C.green},checkText:{color:C.bg,fontWeight:"900"},taskTitle:{color:C.text,fontSize:13,fontWeight:"700"},done:{color:C.muted,textDecorationLine:"line-through"},weekly:{backgroundColor:"#1E3540",borderRadius:20,padding:17,gap:12,borderColor:"#355968",borderWidth:1},weekTitle:{color:C.text,fontSize:16,fontWeight:"800",marginTop:4},weekStats:{flexDirection:"row",alignItems:"center",justifyContent:"space-around",paddingVertical:5},weekStat:{alignItems:"center",gap:4},weekVal:{color:C.gold,fontSize:18,fontWeight:"900"},divider:{height:32,width:1,backgroundColor:C.line},tip:{color:C.green,backgroundColor:"#172B34",borderRadius:12,padding:11,fontSize:12,lineHeight:19},focus:{backgroundColor:"#22303D",borderRadius:21,padding:17,gap:11,borderColor:"#5A513A",borderWidth:1},timeSmall:{color:C.gold,fontSize:25,fontWeight:"800"},button:{backgroundColor:C.gold,padding:13,borderRadius:14,alignItems:"center"},buttonText:{color:C.bg,fontSize:13,fontWeight:"900"},setting:{flexDirection:"row",alignItems:"center",justifyContent:"space-between",borderRadius:17,paddingHorizontal:14,paddingVertical:11,backgroundColor:C.panel,borderColor:C.line,borderWidth:1},foot:{color:C.muted,fontSize:11,lineHeight:18,textAlign:"center",paddingHorizontal:8}
});
