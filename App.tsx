
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Calendar as CalendarIcon, 
  Moon, 
  Sun, 
  Clock, 
  Flag, 
  ChevronLeft, 
  ChevronRight, 
  Globe, 
  Sparkles, 
  Zap, 
  Star, 
  ShieldAlert, 
  CalendarCheck,
  WifiOff,
  CloudDownload,
  Image as ImageIcon,
  Home,
  Info,
  Award,
  Play,
  Square,
  Wind,
  Edit3,
  Keyboard,
  Copy,
  Check
} from 'lucide-react';
import { format, addMonths, endOfMonth, eachDayOfInterval, isSameDay, isToday } from 'date-fns';
import { getDayInfo, getTamilDate, getAllVasthuDaysForYear } from './utils/tamilDateHelper';
import { Language, DayInfo } from './types';
import { TAMIL_MONTHS, WEEKDAYS, FESTIVALS } from './constants';
import PanchangamItem from './components/PanchangamItem';
import { getSpiritualInsight, generateDeityImage } from './services/geminiService';
import { playOmMantra, stopMantra } from './services/audioService';
import TamilKeyboard from './components/TamilKeyboard';

const App: React.FC = () => {
  // Persistence: Initialize from localStorage
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [language, setLanguage] = useState<Language>(() => {
    return (localStorage.getItem('tc_language') as Language) || 'ta';
  });
  
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('tc_dark_mode');
    return saved === 'true';
  });

  const [insight, setInsight] = useState<string | null>(null);
  const [deityImage, setDeityImage] = useState<string | null>(null);
  const [isCached, setIsCached] = useState(false);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [showVasthuSchedule, setShowVasthuSchedule] = useState(false);
  
  // Meditation states
  const [isMantraPlaying, setIsMantraPlaying] = useState(false);
  const [loadingMantra, setLoadingMantra] = useState(false);

  // Journal states
  const [journalText, setJournalText] = useState('');
  const [showKeyboard, setShowKeyboard] = useState(false);
  const [copied, setCopied] = useState(false);
  const journalRef = useRef<HTMLTextAreaElement>(null);

  const dayInfo = useMemo(() => getDayInfo(selectedDate), [selectedDate]);
  
  const vasthuDaysList = useMemo(() => {
    return getAllVasthuDaysForYear(selectedDate.getFullYear());
  }, [selectedDate.getFullYear()]);

  const monthDays = useMemo(() => {
    const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
    const end = endOfMonth(currentMonth);
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  // Sync connectivity status
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync language to localStorage
  useEffect(() => {
    localStorage.setItem('tc_language', language);
  }, [language]);

  // Sync dark mode to localStorage and document class
  useEffect(() => {
    localStorage.setItem('tc_dark_mode', String(isDarkMode));
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  // Load cached insight and image if available
  useEffect(() => {
    const dateStr = format(selectedDate, 'yyyyMMdd');
    const insightKey = `insight_${dateStr}_${language}`;
    const imageKey = `deity_image_${dateStr}`;
    
    const cachedInsight = localStorage.getItem(insightKey);
    const cachedImage = localStorage.getItem(imageKey);

    if (cachedInsight) {
      setInsight(cachedInsight);
      setIsCached(true);
    } else {
      setInsight(null);
      setIsCached(false);
    }

    if (cachedImage) {
      setDeityImage(cachedImage);
    } else {
      setDeityImage(null);
      // Auto-generate image if online and no cached image for today
      if (isOnline && isToday(selectedDate)) {
        fetchDeityImage();
      }
    }
  }, [selectedDate, language]);

  const fetchInsight = async () => {
    if (!isOnline) {
      alert(t("Internet connection required.", "இணைய இணைப்பு தேவை."));
      return;
    }

    setLoadingInsight(true);
    try {
      const data = await getSpiritualInsight(dayInfo.panchangam.tithi, dayInfo.panchangam.nakshatram, language);
      if (data) {
        setInsight(data);
        setIsCached(false);
        const cacheKey = `insight_${format(selectedDate, 'yyyyMMdd')}_${language}`;
        localStorage.setItem(cacheKey, data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingInsight(false);
    }
  };

  const fetchDeityImage = async () => {
    if (!isOnline) return;
    setLoadingImage(true);
    try {
      const img = await generateDeityImage("Lord Murugan with Vel and Peacock");
      if (img) {
        setDeityImage(img);
        localStorage.setItem(`deity_image_${format(selectedDate, 'yyyyMMdd')}`, img);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingImage(false);
    }
  };

  const toggleMantra = async () => {
    if (isMantraPlaying) {
      stopMantra();
      setIsMantraPlaying(false);
    } else {
      setLoadingMantra(true);
      const success = await playOmMantra(() => setIsMantraPlaying(false));
      setLoadingMantra(false);
      if (success) setIsMantraPlaying(true);
    }
  };

  const handleKeyClick = (char: string) => {
    setJournalText(prev => prev + char);
    journalRef.current?.focus();
  };

  const handleBackspace = () => {
    setJournalText(prev => prev.slice(0, -1));
    journalRef.current?.focus();
  };

  const handleEnter = () => {
    setJournalText(prev => prev + '\n');
    journalRef.current?.focus();
  };

  const handleSpace = () => {
    setJournalText(prev => prev + ' ');
    journalRef.current?.focus();
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(journalText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleLanguage = () => setLanguage(prev => prev === 'ta' ? 'en' : 'ta');
  const toggleDarkMode = () => setIsDarkMode(prev => !prev);

  const handlePrevMonth = () => setCurrentMonth(prev => addMonths(prev, -1));
  const handleNextMonth = () => setCurrentMonth(prev => addMonths(prev, 1));

  const t = (en: string, ta: string) => language === 'ta' ? ta : en;

  return (
    <div className={`min-h-screen pb-12 transition-all duration-300 ${language === 'ta' ? 'tamil-font' : ''} bg-slate-50 dark:bg-slate-950`} lang={language}>
      {/* Header */}
      <header className="sticky top-0 z-50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-orange-600 p-2 rounded-lg shadow-lg shadow-orange-200 dark:shadow-orange-900/20">
              <CalendarIcon className="w-6 h-6 text-white" />
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              {t("Tamil Calendar Pro", "தமிழ் கேலெண்டர் ப்ரோ")}
            </h1>
          </div>
          
          <div className="flex items-center space-x-2">
            {!isOnline && (
              <div className="hidden sm:flex items-center text-red-500 bg-red-50 dark:bg-red-950/30 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider mr-2">
                <WifiOff className="w-3 h-3 mr-1" /> {t("Offline", "ஆஃப்லைன்")}
              </div>
            )}
            
            <button 
              onClick={toggleDarkMode}
              className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button 
              onClick={toggleLanguage}
              className="flex items-center space-x-2 px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700 shadow-sm"
            >
              <Globe className="w-4 h-4 text-orange-600" />
              <span className="text-sm font-bold">{language === 'ta' ? 'English' : 'தமிழ்'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Calendar View & Journal */}
        <div className="lg:col-span-7 space-y-8">
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 overflow-hidden">
            <div className="p-6 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center space-x-4">
                <button onClick={handlePrevMonth} className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-full transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700 active:scale-95">
                  <ChevronLeft className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                </button>
                <div className="text-center">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {format(currentMonth, 'MMMM yyyy')}
                  </h2>
                  <p className="text-sm text-orange-600 dark:text-orange-500 font-semibold">
                    {t(
                      TAMIL_MONTHS[getTamilDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)).monthIndex].en + " - " + TAMIL_MONTHS[getTamilDate(endOfMonth(currentMonth)).monthIndex].en,
                      TAMIL_MONTHS[getTamilDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)).monthIndex].ta + " - " + TAMIL_MONTHS[getTamilDate(endOfMonth(currentMonth)).monthIndex].ta
                    )}
                  </p>
                </div>
                <button onClick={handleNextMonth} className="p-2 hover:bg-white dark:hover:bg-slate-700 rounded-full transition-all border border-transparent hover:border-slate-200 dark:hover:border-slate-700 active:scale-95">
                  <ChevronRight className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                </button>
              </div>
              <button 
                onClick={() => {setSelectedDate(new Date()); setCurrentMonth(new Date());}}
                className="text-xs font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/20 px-4 py-2 rounded-full hover:bg-orange-100 dark:hover:bg-orange-900/30 transition-colors"
              >
                {t("Today", "இன்று")}
              </button>
            </div>

            <div className="p-4 grid grid-cols-7 gap-1">
              {WEEKDAYS.map(day => (
                <div key={day.en} className="text-center py-3 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase">
                  {t(day.shortEn, day.shortTa)}
                </div>
              ))}
              
              {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() }).map((_, i) => (
                <div key={`empty-${i}`} className="p-2" />
              ))}

              {monthDays.map(date => {
                const isSel = isSameDay(date, selectedDate);
                const isTod = isToday(date);
                const info = getDayInfo(date);
                const tDate = info.tamilDate;
                const hasVasthu = info.panchangam.isVasthuDay;
                const hasFestival = info.panchangam.festivals.length > 0;
                const isAuspicious = info.panchangam.isAuspicious;
                
                // Color coding logic
                let cellBg = 'bg-white dark:bg-slate-900';
                let cellBorder = 'border-transparent';
                
                if (isSel) {
                  cellBg = 'bg-orange-600 text-white shadow-lg shadow-orange-300 dark:shadow-orange-900/50 z-10 scale-105';
                  cellBorder = 'border-orange-600';
                } else if (isTod) {
                  cellBorder = 'border-orange-200 dark:border-orange-900/50';
                } else if (hasFestival) {
                  cellBg = 'bg-amber-50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/50';
                  cellBorder = 'border-amber-100 dark:border-amber-900/30';
                } else if (hasVasthu) {
                  cellBg = 'bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50';
                  cellBorder = 'border-emerald-100 dark:border-emerald-900/30';
                } else if (isAuspicious) {
                  cellBg = 'bg-indigo-50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50';
                  cellBorder = 'border-indigo-100 dark:border-indigo-900/30';
                } else {
                  cellBg = 'bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800';
                }

                return (
                  <button
                    key={date.toISOString()}
                    onClick={() => setSelectedDate(date)}
                    className={`relative p-2 h-16 md:h-20 flex flex-col items-center justify-between rounded-2xl transition-all border-2 ${cellBg} ${cellBorder} ${!isSel ? 'text-slate-800 dark:text-slate-200' : ''}`}
                  >
                    <span className="text-sm font-bold">{format(date, 'd')}</span>
                    <span className={`text-[10px] font-bold ${isSel ? 'text-orange-100' : 'text-slate-400 dark:text-slate-500'}`}>
                      {tDate.day}
                    </span>
                    
                    <div className="absolute top-1 right-1 flex flex-col items-end gap-0.5">
                      {hasFestival && (
                        <div className={`w-1.5 h-1.5 rounded-full ${isSel ? 'bg-white' : 'bg-orange-500 animate-pulse'}`}></div>
                      )}
                      {hasVasthu && (
                        <Home className={`w-2.5 h-2.5 ${isSel ? 'text-white' : 'text-emerald-500'}`} />
                      )}
                      {isAuspicious && (
                        <Star className={`w-2.5 h-2.5 ${isSel ? 'text-white' : 'text-indigo-500'}`} />
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* New: Spiritual Journal Section */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl shadow-xl shadow-slate-200/50 dark:shadow-black/20 border border-slate-100 dark:border-slate-800 overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 bg-indigo-50/30 dark:bg-indigo-950/10">
              <div className="flex items-center space-x-3">
                <Edit3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="font-bold text-slate-800 dark:text-slate-200">{t("Spiritual Journal", "ஆன்மீகக் குறிப்பேடு")}</h3>
              </div>
              <div className="flex items-center space-x-2">
                <button 
                  onClick={copyToClipboard}
                  className="p-2 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors"
                  title={t("Copy to Clipboard", "நகலெடு")}
                >
                  {copied ? <Check className="w-5 h-5 text-emerald-500" /> : <Copy className="w-5 h-5" />}
                </button>
                <button 
                  onClick={() => setShowKeyboard(!showKeyboard)}
                  className={`flex items-center space-x-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    showKeyboard 
                      ? 'bg-indigo-600 text-white shadow-md' 
                      : 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800'
                  }`}
                >
                  <Keyboard className="w-4 h-4" />
                  <span>{t("Tamil Keyboard", "தமிழ் விசைப்பலகை")}</span>
                </button>
              </div>
            </div>
            
            <div className="p-4 space-y-4">
              <textarea
                ref={journalRef}
                value={journalText}
                onChange={(e) => setJournalText(e.target.value)}
                placeholder={t("Write your reflections or prayers here...", "உங்கள் சிந்தனைகள் அல்லது பிரார்த்தனைகளை இங்கே எழுதுங்கள்...")}
                className="w-full h-32 p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-2xl text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all resize-none tamil-font"
              ></textarea>
              
              {showKeyboard && (
                <TamilKeyboard 
                  onKeyClick={handleKeyClick}
                  onBackspace={handleBackspace}
                  onEnter={handleEnter}
                  onSpace={handleSpace}
                />
              )}
            </div>
          </div>
          
          {/* Legend */}
          <div className="p-4 bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800">
            <h5 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 mb-3 px-1">{t("Significance Guide", "நாள் குறிப்புகள்")}</h5>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
               <div className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-100 dark:border-amber-900/30 flex items-center justify-center">
                   <div className="w-1.5 h-1.5 rounded-full bg-orange-500"></div>
                 </div>
                 <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t("Festival", "விசேஷம்")}</span>
               </div>
               <div className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-100 dark:border-emerald-900/30 flex items-center justify-center">
                   <Home className="w-3.5 h-3.5 text-emerald-500" />
                 </div>
                 <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t("Vasthu", "வாஸ்து")}</span>
               </div>
               <div className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/30 flex items-center justify-center">
                   <Star className="w-3.5 h-3.5 text-indigo-500" />
                 </div>
                 <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t("Auspicious", "சுப முகூர்த்தம்")}</span>
               </div>
               <div className="flex items-center space-x-2">
                 <div className="w-8 h-8 rounded-lg border-2 border-orange-200 dark:border-orange-900/50 flex items-center justify-center">
                   <div className="w-1.5 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700"></div>
                 </div>
                 <span className="text-xs font-bold text-slate-600 dark:text-slate-400">{t("Today", "இன்று")}</span>
               </div>
            </div>
          </div>
        </div>

        {/* Right Column: Daily Details */}
        <div className="lg:col-span-5 space-y-6">
          {/* Main Today Card with Divine Image */}
          <div className="relative group bg-slate-900 dark:bg-black rounded-3xl overflow-hidden shadow-2xl shadow-orange-200/20 dark:shadow-black/40 min-h-[320px] flex flex-col justify-end">
            {loadingImage ? (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-900">
                <div className="animate-pulse flex flex-col items-center">
                  <ImageIcon className="w-12 h-12 text-slate-700 mb-2" />
                  <span className="text-xs text-slate-500 font-bold">{t("Generating Divine Image...", "தெய்வீகத் தோற்றம் உருவாகிறது...")}</span>
                </div>
              </div>
            ) : deityImage ? (
              <img src={deityImage} alt="Divine Presence" className="absolute inset-0 w-full h-full object-cover opacity-60 group-hover:scale-105 transition-transform duration-700" />
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-orange-600 to-orange-800 opacity-100"></div>
            )}
            
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>
            
            <div className="relative z-10 p-8 text-white">
              <p className="text-orange-400 font-bold uppercase tracking-widest text-[10px] mb-2 flex items-center">
                <Sun className="w-3 h-3 mr-1.5" />
                {t(format(selectedDate, 'EEEE, MMMM d, yyyy'), format(selectedDate, 'EEEE') + ", " + format(selectedDate, 'MMMM d, yyyy'))}
              </p>
              <h3 className="text-4xl font-extrabold mb-1 drop-shadow-lg">
                {t(dayInfo.tamilDate.monthName, dayInfo.tamilDate.taMonthName)} {dayInfo.tamilDate.day}
              </h3>
              <p className="text-slate-300 text-sm font-bold">
                {t("Tamil Year", "தமிழ் வருடம்")}: {dayInfo.tamilDate.year}
              </p>
              
              <div className="mt-6 flex flex-wrap gap-2">
                {dayInfo.panchangam.isAuspicious && (
                  <span className="inline-flex items-center bg-indigo-600/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-indigo-500/50">
                    <Star className="w-3 h-3 mr-2" /> {t("Subha Muhurtham", "சுப முகூர்த்தம்")}
                  </span>
                )}
                {dayInfo.panchangam.isVasthuDay && (
                  <span className="inline-flex items-center bg-emerald-600/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-emerald-500/50">
                    <Home className="w-3 h-3 mr-2" /> {t("Vasthu Day", "வாஸ்து நாள்")}
                  </span>
                )}
                {dayInfo.panchangam.festivals.length > 0 ? (
                  dayInfo.panchangam[language === 'ta' ? 'taFestivals' : 'festivals'].map(f => (
                    <span key={f} className="inline-flex items-center bg-orange-600/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold border border-orange-500/50">
                      <Flag className="w-3 h-3 mr-2" /> {f}
                    </span>
                  ))
                ) : (
                  <span className="text-xs italic text-slate-400 font-medium">
                    {t("A peaceful day of blessings", "இன்று அருளாசி நிறைந்த நாள்")}
                  </span>
                )}
              </div>
            </div>

            {isOnline && !deityImage && !loadingImage && (
              <button 
                onClick={fetchDeityImage} 
                className="absolute top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-colors border border-white/20"
                title={t("Generate Divine Image", "தெய்வீகத் தோற்றம் பெறு")}
              >
                <ImageIcon className="w-4 h-4 text-white" />
              </button>
            )}
          </div>

          {/* Meditation Corner */}
          <div className="bg-gradient-to-br from-indigo-600 to-violet-700 dark:from-indigo-900 dark:to-violet-950 rounded-3xl p-6 shadow-xl shadow-indigo-200/40 dark:shadow-none text-white overflow-hidden relative group">
             <div className="absolute -right-4 -top-4 opacity-10 transform rotate-12 transition-transform group-hover:rotate-0">
               <Wind className="w-24 h-24" />
             </div>
             
             <div className="relative z-10">
               <div className="flex items-center justify-between mb-4">
                 <div className="flex items-center space-x-2">
                   <div className="p-2 bg-white/20 backdrop-blur-md rounded-xl">
                     <Wind className="w-5 h-5 text-indigo-100" />
                   </div>
                   <h4 className="font-bold text-lg">{t("Meditation Corner", "தியான மண்டபம்")}</h4>
                 </div>
                 {isMantraPlaying && (
                   <span className="flex items-center text-[10px] font-bold bg-white/20 px-2 py-1 rounded-full animate-pulse uppercase tracking-wider">
                     {t("Chanting...", "ஓம் ஓதித்தல்...")}
                   </span>
                 )}
               </div>

               <p className="text-indigo-100 text-sm mb-6 leading-relaxed">
                 {t("Take a deep breath and listen to the sacred Om mantra for inner peace.", "மன அமைதிக்காக ஓம் எனும் புனித மந்திரத்தைக் கேட்டு மகிழுங்கள்.")}
               </p>

               <button 
                onClick={toggleMantra}
                disabled={loadingMantra || !isOnline}
                className={`w-full py-4 rounded-2xl flex items-center justify-center space-x-3 transition-all active:scale-95 shadow-lg border-b-4 ${
                  isMantraPlaying 
                    ? 'bg-rose-500 hover:bg-rose-600 border-rose-700' 
                    : 'bg-white text-indigo-600 hover:bg-indigo-50 border-indigo-200'
                } disabled:opacity-50`}
               >
                 {loadingMantra ? (
                   <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>
                 ) : isMantraPlaying ? (
                   <>
                    <Square className="w-5 h-5 fill-current" />
                    <span className="font-bold uppercase tracking-widest">{t("Stop Chanting", "நிறுத்து")}</span>
                   </>
                 ) : (
                   <>
                    <Play className="w-5 h-5 fill-current" />
                    <span className="font-bold uppercase tracking-widest">{t("Listen Om Mantra", "ஓம் மந்திரம்")}</span>
                   </>
                 )}
               </button>
               
               {!isOnline && (
                 <p className="mt-3 text-[10px] text-center text-indigo-200/60 font-medium">
                   {t("Offline: Meditation audio requires internet", "ஆஃப்லைன்: தியானத்திற்கு இணையம் தேவை")}
                 </p>
               )}
             </div>
          </div>

          {/* Vasthu Info Card (Conditional) */}
          {dayInfo.panchangam.isVasthuDay && (
            <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900 rounded-3xl p-5 flex items-center space-x-4">
               <div className="bg-emerald-600 p-3 rounded-2xl shadow-lg shadow-emerald-200 dark:shadow-none">
                 <Home className="w-6 h-6 text-white" />
               </div>
               <div>
                 <h4 className="text-emerald-900 dark:text-emerald-400 font-bold text-sm">{t("Auspicious Vasthu Time", "வாஸ்து செய்ய உகந்த நேரம்")}</h4>
                 <p className="text-emerald-700 dark:text-emerald-300 font-extrabold text-lg">
                   {t(dayInfo.panchangam.vasthuTime || "", dayInfo.panchangam.taVasthuTime || "")}
                 </p>
               </div>
            </div>
          )}

          {/* Panchangam Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
             <PanchangamItem 
                label={t("Tithi", "திதி")} 
                value={t(dayInfo.panchangam.tithi, dayInfo.panchangam.taTithi)} 
                icon={<Moon className="w-5 h-5" />} 
                colorClass="bg-indigo-50 dark:bg-indigo-950/30 text-indigo-600 dark:text-indigo-400"
             />
             <PanchangamItem 
                label={t("Nakshatram", "நட்சத்திரம்")} 
                value={t(dayInfo.panchangam.nakshatram, dayInfo.panchangam.taNakshatram)} 
                icon={<Star className="w-5 h-5" />} 
                colorClass="bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400"
             />
             <PanchangamItem 
                label={t("Rahu Kalam", "ராகு காலம்")} 
                value={dayInfo.panchangam.rahuKalam} 
                icon={<ShieldAlert className="w-5 h-5" />} 
                colorClass="bg-red-50 dark:bg-red-950/30 text-red-600 dark:text-red-400"
             />
             <PanchangamItem 
                label={t("Gulikai", "குளிகை")} 
                value={dayInfo.panchangam.gulikai} 
                icon={<Clock className="w-5 h-5" />} 
                colorClass="bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400"
             />
              <PanchangamItem 
                label={t("Yamagandam", "எமகண்டம்")} 
                value={dayInfo.panchangam.yamagandam} 
                icon={<Zap className="w-5 h-5" />} 
                colorClass="bg-yellow-50 dark:bg-yellow-950/30 text-yellow-600 dark:text-yellow-400"
             />
             <PanchangamItem 
                label={t("Yoga / Karana", "யோகம் / கரணம்")} 
                value={`${dayInfo.panchangam.yogam} / ${dayInfo.panchangam.karanam}`} 
                icon={<CalendarCheck className="w-5 h-5" />} 
                colorClass="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400"
             />
          </div>

          {/* AI Insights Section */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-100 dark:border-slate-800 shadow-lg shadow-slate-200/50 dark:shadow-black/20">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-5 h-5 text-orange-500" />
                <h4 className="font-bold text-slate-900 dark:text-white">{t("Spiritual Insight", "ஆன்மீக விளக்கம்")}</h4>
                {isCached && !loadingInsight && insight && (
                  <span className="flex items-center text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded uppercase">
                    <CloudDownload className="w-3 h-3 mr-1" /> {t("Offline Cached", "ஆஃப்லைன் சேமிப்பு")}
                  </span>
                )}
              </div>
              {!insight && !loadingInsight && (
                 <button 
                  onClick={fetchInsight}
                  className="text-xs font-bold text-white bg-slate-900 dark:bg-orange-600 px-4 py-2 rounded-xl hover:bg-slate-800 dark:hover:bg-orange-700 transition-all active:scale-95 shadow-md shadow-slate-200 dark:shadow-black/40 disabled:opacity-50"
                  disabled={!isOnline}
                >
                  {t("Generate", "விளக்கம் பெறு")}
                </button>
              )}
            </div>

            {loadingInsight ? (
              <div className="flex items-center justify-center py-8">
                 <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
                 <span className="ml-3 text-slate-500 dark:text-slate-400 text-sm font-bold">{t("Calculating insights...", "கணக்கிடப்படுகிறது...")}</span>
              </div>
            ) : insight ? (
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-2xl p-5 text-slate-700 dark:text-slate-300 text-sm leading-relaxed italic border border-slate-100 dark:border-slate-800 shadow-inner">
                "{insight}"
                {isOnline && isCached && (
                  <button onClick={fetchInsight} className="block mt-2 text-[10px] font-bold text-orange-600 dark:text-orange-400 hover:underline">
                    {t("Update with latest AI insights?", "புதிய விளக்கம் வேண்டுமா?")}
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-4">
                <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-3">
                  {t("Get AI-powered spiritual significance of today's astral alignment.", "இன்றைய திதி மற்றும் நட்சத்திரத்தின் சிறப்புகளை AI மூலம் அறியவும்.")}
                </p>
                {!isOnline && (
                   <p className="text-[10px] text-red-400 font-bold uppercase tracking-wider">
                     {t("Connect to internet to generate first-time insight", "விளக்கம் பெற இணையத்தில் இணையவும்")}
                   </p>
                )}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="mt-12 text-center text-slate-400 dark:text-slate-600 text-xs px-4">
        <p className="font-bold opacity-80">© {new Date().getFullYear()} Tamil Calendar Pro. {t("All spiritual data for guidance only.", "அனைத்து ஆன்மீக தகவல்கல்கள் வழிகாட்டுதலுக்கு மட்டுமே.")}</p>
      </footer>
    </div>
  );
};

export default App;
