import type { LocaleCode } from "./types";

export type TranslationBundle = {
  brandTitle: string;
  brandSubtitle: string;
  skipToContent: string;
  navAria: string;
  navGarden: string;
  navScan: string;
  navShelf: string;
  navVoiceStudio: string;
  childProfileBadge: (name: string, age: number) => string;
  languageAria: string;
  soundOnAria: string;
  soundOffAria: string;
  bedtimeOnAria: string;
  bedtimeOffAria: string;
  bedtimeShort: string;
  adultButton: string;
  adultAria: string;
  footerTagline: string;
  footerInspect: string;
  introEyebrow: string;
  introModalTitle: string;
  introSlides: { title: string; body: string }[];
  introSkip: string;
  introNext: string;
  introEnter: string;
  gardenTitle: string;
  gardenTitleNamed: (name: string) => string;
  gardenSubtitle: string;
  gardenSelectFriend: string;
  gardenFriendHint: string;
  gardenHideGuide: string;
  gardenDemoNote: string;
  gardenBooksButton: string;
  gardenScanButton: string;
  gardenPlayGreeting: string;
  gardenStopGreeting: string;
  gardenOpenStory: string;
  gardenGreetingNotice: string;
  gardenStudioVoiceLink: string;
  gardenReadyDemo: string;
  gardenUnavailableDemo: string;
  gardenReadyLive: string;
  sparkLabel: (count: number) => string;
  friendChooseAria: (species: string, name: string) => string;
  photoPreparing: string;
  shelfBack: string;
  shelfTitle: string;
  shelfSubtitle: string;
  shelfMemoryGarden: string;
  shelfMemoryEmpty: string;
  shelfMemoryHint: (count: number) => string;
  shelfFilterAll: string;
  shelfFavoritesOnly: string;
  shelfSpecies: Record<"rabbit" | "cat" | "dog" | "duck" | "turtle", string>;
  shelfEmptyTitle: string;
  shelfEmptyCta: string;
  shelfPagesMeta: (pages: number, langs: number) => string;
  shelfResumePage: (page: number) => string;
  shelfCompletedBadge: string;
  shelfEpicBadge: string;
  shelfAllStarsLine: string;
  shelfFavAdd: string;
  shelfFavRemove: string;
  readerBack: string;
  readerInspect: string;
  readerParts: Record<string, string>;
  readerPlay: string;
  readerPause: string;
  readerLoading: string;
  readerReplay: string;
  readerPrev: string;
  readerNext: string;
  readerPageSelect: string;
  readerPageAria: (num: number) => string;
  readerAutoTurn: string;
  readerHighlightWords: string;
  readerHighlightUnavailable: string;
  readerSpeedLabel: string;
  readerAmbienceToggle: string;
  readerSleepStopToggle: string;
  readerJourneyTitle: string;
  readerListenHint: string;
  readerReloadAudio: string;
  readerVideoWatchBtn: string;
  readerVideoPlaying: string;
  readerVideoTheater: string;
  readerVideoExitTheater: string;
  readerVoiceLangBadge: string;
  readerAudioWait: string;
  readerAudioError: string;
  readerNoSpeech: string;
  readerSceneCaptionFull: string;
  readerSceneCaptionIllustration: string;
  readerSceneCaptionPortrait: string;
  readerHowDrawn: string;
  readerHowDrawnSteps: [string, string, string];
  readerSceneCaptionSingle: string;
  readerPipPlay: string;
  readerPipPause: string;
  readerPipStatic: string;
  readerPipAriaPlay: string;
  readerPipAriaPause: string;
  readerLearningTitle: string;
  readerHotspotsLabel: string;
  readerReflectLabel: string;
  readerVocabLabel: string;
  readerVocabEmpty: string;
  readerReflectSkip: string;
  readerReflectAck: string;
  readerHotspotEmpty: string;
  readerTalkTogether: string;
  readerTapFriendHint: string;
  readerProgressSaved: (page: number) => string;
  completionModalTitle: string;
  completionHeading: string;
  completionBody: string;
  completionGoShelf: string;
  completionMeetAnother: string;
  demoModalTitle: string;
  demoHeading: string;
  demoLead: string;
  demoMatchFound: string;
  demoMatchMissing: string;
  demoOpenBook: (name: string) => string;
  demoNoneFound: string;
  demoRecheck: string;
  adultModalTitle: string;
  adultHeading: string;
  adultLead: string;
  adultTabFamily: string;
  adultTabTechnical: string;
  adultLanguageLabel: string;
  adultGuideVoiceToggle: string;
  adultCharacterVoiceToggle: string;
  adultAmbienceToggle: string;
  adultAmbienceVolume: string;
  adultSfxToggle: string;
  adultBedtimeDefault: string;
  adultVoicesLink: string;
  adultVoiceStudioLink: string;
  adultTokenLabel: string;
  adultTokenHelp: string;
  adultUploadIdle: string;
  adultUploadBusy: string;
  adultUploadSpec: string;
  adultUploadPrivacy: string;
  adultDemoNotice: string;
  adultBatchLabel: string;
  adultBatchDemoCta: string;
  adultBatchLiveCta: (count: number) => string;
  adultBatchHint: string;
  adultOpenCurrentInspect: string;
  adultSystemSummary: string;
  adultModeLabel: string;
  adultKeysNote: string;
  adultRecentJob: string;
  inspectorModalTitle: string;
  inspectorDemoBanner: (provider: string, hasChar: boolean) => string;
  inspectorR2Banner: string;
  inspectorScanTitle: string;
  inspectorScanDemoReason: string;
  inspectorScanLiveConf: (pct: number) => string;
  inspectorStructureTitle: string;
  inspectorStructureValue: string;
  inspectorStructureAreas: (count: number) => string;
  inspectorAudioTitle: string;
  inspectorAudioValue: (stories: number, audioLangs: number) => string;
  inspectorTabOverview: string;
  inspectorTabPrompts: string;
  inspectorTabQuality: string;
  inspectorTabEvents: string;
  inspectorQualitySummary: string;
  inspectorQualityEmpty: string;
  inspectorQualityRow: (lang: string, passed: boolean, repairs: number) => string;
  inspectorViewReport: string;
  inspectorBackTranslationRow: (lang: string, diffs: number) => string;
  inspectorViewDiff: string;
  inspectorTimingNote: (sources: string) => string;
  inspectorPromptsTitle: string;
  inspectorEventsTitle: string;
  inspectorArtifactsTitle: string;
  inspectorDownloadZip: string;
  inspectorStandaloneViewer: string;
  loadingGarden: string;
  loadingCheckDemo: string;
  loadingBook: string;
  loadingSubDemo: string;
  closeLabel: string;
  dismissToast: string;
  jobTitleWorking: string;
  jobTitleDone: string;
  jobHeadingWaitError: string;
  jobHeadingReady: string;
  jobHeadingUnknown: string;
  jobHeadingFailed: string;
  jobHeadingBuilding: string;
  jobReturnReady: string;
  jobReturnBuilding: string;
  jobBackGarden: string;
  jobOpenBook: string;
  jobRetry: string;
  jobRecheckPoll: string;
  stages: Record<string, string>;
  errors: {
    network: string;
    unauthorized: string;
    forbidden: string;
    notFound: string;
    tooLargePixels: string;
    tooLargeBytes: string;
    rateLimited: string;
    unavailable: string;
    badImage: string;
    unknownPhoto: string;
    generic: string;
    reloadGarden: string;
    reopenBook: string;
    recheckDemo: string;
    retryJob: string;
  };
  welcomeBadge: string;
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeNameLabel: string;
  welcomeNamePlaceholder: string;
  welcomeAgeLabel: string;
  welcomeAgeUnit: string;
  welcomeContinueScan: string;
  welcomeSkipGarden: string;
  scanStepEyebrow: string;
  scanTitle: string;
  scanSubtitle: string;
  scanCameraBtn: string;
  scanCaptureBtn: string;
  scanCancelCameraBtn: string;
  scanUploadBtn: string;
  scanQuickTitle: string;
  scanUnknownSampleTag: string;
  scanScanning: string;
  scanResultSpecies: string;
  scanResultColor: string;
  scanResultConfidence: string;
  scanMatchCta: (name: string) => string;
  scanOpenGardenFriendBtn: (name: string) => string;
  scanUnknownTitle: string;
  scanUnknownBody: string;
  scanRetryBtn: string;
  scanGoGardenBtn: string;
  scanLiveTag: string;
  scanFixtureTag: string;
  scanNoCameraError: string;
  scanEditProfileBtn: string;
  speciesLabels: Record<string, string>;
  colorLabels: Record<string, string>;
};

const VI: TranslationBundle = {
  brandTitle: "Firefly Garden",
  brandSubtitle: "KHU VƯỜN KỂ CHUYỆN",
  skipToContent: "Đến nội dung",
  navAria: "Điều hướng chính",
  navGarden: "Khu vườn",
  navScan: "Tạo truyện",
  navShelf: "Tủ sách của bé",
  navVoiceStudio: "Phòng thử giọng",
  childProfileBadge: (name, age) => `Bé ${name} · ${age} tuổi`,
  languageAria: "Chọn ngôn ngữ",
  soundOnAria: "Tắt lời hướng dẫn",
  soundOffAria: "Bật lời hướng dẫn",
  bedtimeOnAria: "Tắt chế độ đọc trước giờ ngủ",
  bedtimeOffAria: "Bật chế độ đọc trước giờ ngủ",
  bedtimeShort: "Giờ ngủ",
  adultButton: "Người lớn",
  adultAria: "Dành cho người lớn",
  footerTagline: "Mỗi trang sách, một phép màu nhỏ.",
  footerInspect: "Kiểm tra kỹ thuật",
  introEyebrow: "CHÀO BÉ ĐẾN VỚI FIREFLY GARDEN",
  introModalTitle: "Chào mừng đến Firefly Garden",
  introSlides: [
    {
      title: "Một khu vườn cổ tích…",
      body: "Ở Firefly Garden, mỗi người bạn đều có một câu chuyện dịu dàng và phép màu nhỏ để sẻ chia.",
    },
    {
      title: "Năm người bạn, năm điều đẹp.",
      body: "Dũng cảm, tò mò, tử tế, sáng tạo và kiên trì. Cùng nhau, những bước nhỏ làm nên phép màu.",
    },
    {
      title: "Câu chuyện đang chờ bé.",
      body: "Chạm vào một bạn nhỏ để nghe lời chào riêng và cùng nhau bước vào những chuyến phiêu lưu đầy cảnh sắc!",
    },
  ],
  introSkip: "Bỏ qua",
  introNext: "Tiếp nào",
  introEnter: "Bước vào Firefly Garden",
  gardenTitle: "Hôm nay, mình đi cùng ai?",
  gardenTitleNamed: (name) => `Chào ${name}, hôm nay mình đi cùng ai?`,
  gardenSubtitle: "Chạm vào một bạn nhỏ để làm quen, nghe bạn chào và mở truyện nhé!",
  gardenSelectFriend: "Chọn một người bạn",
  gardenFriendHint: "Chạm vào người bạn mà bé muốn trò chuyện nhé!",
  gardenHideGuide: "Ẩn hướng dẫn",
  gardenDemoNote: "",
  gardenBooksButton: "Tủ sách & kỷ niệm",
  gardenScanButton: "Chụp / Quét ảnh bạn thú",
  gardenPlayGreeting: "Nghe bạn chào",
  gardenStopGreeting: "Dừng lời chào",
  gardenOpenStory: "Xem & nghe truyện",
  gardenGreetingNotice: "Lời chào riêng · Giọng kể bản ngữ",
  gardenStudioVoiceLink: "Nghe thử giọng các bạn nhỏ",
  gardenReadyDemo: "Truyện tương tác 4 ngôn ngữ",
  gardenUnavailableDemo: "Truyện tương tác đang sẵn sàng",
  gardenReadyLive: "Tạo truyện theo ảnh đã chọn",
  sparkLabel: (count) => `${count} tia sáng`,
  friendChooseAria: (species, name) => `Làm quen và chọn ${species} ${name}`,
  photoPreparing: "Ảnh của bạn nhỏ đang được chuẩn bị. Bé thử một người bạn khác nhé.",
  shelfBack: "Về khu vườn",
  shelfTitle: "Tủ sách của bé",
  shelfSubtitle: "Một cuộc phiêu lưu, một bông hoa nhỏ nở trong khu vườn kỷ niệm.",
  shelfMemoryGarden: "Khu vườn kỷ niệm",
  shelfMemoryEmpty: "Xem hết một cuốn sách, bé sẽ gieo được bông hoa đầu tiên.",
  shelfMemoryHint: (count) => `Đã nở ${count} bông hoa kỷ niệm từ những cuốn sách bé đã xem hết.`,
  shelfFilterAll: "Tất cả bạn nhỏ",
  shelfFavoritesOnly: "Sách yêu thích",
  shelfSpecies: { rabbit: "Thỏ", cat: "Mèo", dog: "Chó", duck: "Vịt", turtle: "Rùa" },
  shelfEmptyTitle: "Mình cùng mở cuốn sách đầu tiên nhé!",
  shelfEmptyCta: "Chọn một người bạn",
  shelfPagesMeta: (pages, langs) => `${pages} cảnh truyện · ${langs} ngôn ngữ`,
  shelfResumePage: (page) => `Xem tiếp trang ${page}`,
  shelfCompletedBadge: "Đã xem xong",
  shelfEpicBadge: "Đại Hội 30 Trang · 5 Bạn Nhỏ",
  shelfAllStarsLine: "5 Bạn Nhỏ · Mimi, Nori, Bobo, Lulu & Tilo",
  shelfFavAdd: "Thêm vào yêu thích",
  shelfFavRemove: "Bỏ yêu thích",
  readerBack: "Về khu vườn",
  readerInspect: "",
  readerParts: {
    beginning: "Mở đầu",
    problem: "Một điều bất ngờ",
    solution: "Cùng nhau tìm cách",
    happy_ending: "Niềm vui nhỏ",
    chapter_1: "Chương 1: Lòng Dũng Cảm (Thỏ Mimi)",
    chapter_2: "Chương 2: Sự Tò Mò (Mèo Nori)",
    chapter_3: "Chương 3: Lòng Tử Tế (Chó Bobo)",
    chapter_4: "Chương 4: Tính Sáng Tạo (Vịt Lulu)",
    chapter_5: "Chương 5: Tính Kiên Trì (Rùa Tilo)",
  },
  readerPlay: "Xem & Nghe truyện",
  readerPause: "Tạm dừng phim",
  readerLoading: "Đang mở…",
  readerReplay: "Xem lại cảnh này",
  readerPrev: "Cảnh trước",
  readerNext: "Cảnh sau",
  readerPageSelect: "Chọn cảnh",
  readerPageAria: (num) => `Cảnh ${num}`,
  readerAutoTurn: "Tự chuyển cảnh như phim",
  readerHighlightWords: "Chữ chạy theo lời kể",
  readerHighlightUnavailable: "Chữ chạy theo lời kể",
  readerSpeedLabel: "Nhịp kể",
  readerAmbienceToggle: "Âm thanh khu vườn",
  readerSleepStopToggle: "Dừng dịu sau khi hết truyện",
  readerJourneyTitle: "Hành trình của hai bạn",
  readerListenHint: "Chạm để xem phim truyện cổ tích có lồng tiếng nhé!",
  readerReloadAudio: "Phát lại giọng kể",
  readerVideoWatchBtn: "Phát video truyện",
  readerVideoPlaying: "Đang chiếu truyện",
  readerVideoTheater: "Phóng to rạp phim",
  readerVideoExitTheater: "Thu nhỏ khung hình",
  readerVoiceLangBadge: "Giọng Tiếng Việt ấm áp",
  readerAudioWait: "Thiết bị đang chờ bé chạm nút phát. Mình thử lại nhé.",
  readerAudioError: "Giọng kể chưa tải được. Bé vẫn có thể xem cảnh và đọc chữ nhé.",
  readerNoSpeech: "Thiết bị chưa bật giọng đọc. Bé vẫn có thể cùng người lớn xem truyện nhé.",
  readerSceneCaptionFull: "Cảnh phim cổ tích tương tác",
  readerSceneCaptionIllustration: "Tranh minh họa cổ tích",
  readerSceneCaptionPortrait: "Sân khấu hoạt hình hai người bạn",
  readerHowDrawn: "Bạn thú được vẽ thế nào",
  readerHowDrawnSteps: ["Ảnh của bé", "Tranh vẽ 2.5D", "Bạn 3D"],
  readerSceneCaptionSingle: "Nhân vật truyện cổ tích",
  readerPipPlay: "Xem Pip thắt vòng",
  readerPipPause: "Dừng động tác",
  readerPipStatic: "Cảnh tĩnh",
  readerPipAriaPlay: "Xem lại động tác của Pip",
  readerPipAriaPause: "Tạm dừng hoạt cảnh",
  readerLearningTitle: "Khám phá cùng cảnh truyện",
  readerHotspotsLabel: "Chạm xem chi tiết",
  readerReflectLabel: "Nghĩ cùng bạn",
  readerVocabLabel: "Vườn từ vựng",
  readerVocabEmpty: "Chưa có từ khóa cho cảnh này.",
  readerReflectSkip: "Để sau nhé",
  readerReflectAck: "Ý nghĩ thật ấm áp!",
  readerHotspotEmpty: "Chạm vào nhân vật hoặc đồ vật trên tranh để khám phá thêm.",
  readerTalkTogether: "Hai bạn trò chuyện",
  readerTapFriendHint: "Chạm vào hai người bạn trên màn hình để các bạn trò chuyện với nhau nhé!",
  readerProgressSaved: (page) => `Đã nhớ trang ${page}`,
  completionModalTitle: "Một bông hoa vừa nở",
  completionHeading: "Một bông hoa vừa nở vì bé!",
  completionBody: "Câu chuyện của hai người bạn đã có một góc nhỏ dịu dàng trong khu vườn kỷ niệm.",
  completionGoShelf: "Ghé khu vườn kỷ niệm",
  completionMeetAnother: "Gặp thêm một người bạn",
  demoModalTitle: "Sách mẫu có sẵn",
  demoHeading: "Chọn một cuốn sách đã sẵn sàng",
  demoLead: "Những cuốn sách này đã có truyện và giọng kể được chuẩn bị trước.",
  demoMatchFound: "Chọn sách mẫu bên dưới để nghe nhé.",
  demoMatchMissing: "Người bạn đã chọn chưa có đủ sách và giọng đọc offline. Mình có thể nghe cùng một người bạn khác nhé.",
  demoOpenBook: (name) => `Mở sách mẫu ${name}`,
  demoNoneFound: "Chưa tìm thấy sách nghe đầy đủ. Người lớn có thể kiểm tra tài nguyên mẫu.",
  demoRecheck: "Kiểm tra lại sách mẫu",
  adultModalTitle: "Góc phụ huynh",
  adultHeading: "Cùng bé mở một thế giới cổ tích",
  adultLead: "Tùy chỉnh ngôn ngữ, giọng đọc, âm thanh khu vườn và ảnh riêng cho bé.",
  adultTabFamily: "Gia đình",
  adultTabTechnical: "",
  adultLanguageLabel: "Ngôn ngữ của câu chuyện & giọng đọc",
  adultGuideVoiceToggle: "Bật lời hướng dẫn bằng giọng nói",
  adultCharacterVoiceToggle: "Ưu tiên giọng riêng của từng nhân vật",
  adultAmbienceToggle: "Âm thanh khu vườn nhẹ nhàng (suối & gió)",
  adultAmbienceVolume: "Âm lượng nền khu vườn",
  adultSfxToggle: "Âm thanh lật trang & hoa nở dịu nhẹ",
  adultBedtimeDefault: "Giao diện êm dịu cho giờ đi ngủ",
  adultVoicesLink: "Nghe thử giọng các bạn nhỏ",
  adultVoiceStudioLink: "Mở Phòng thử giọng nhân vật",
  adultTokenLabel: "Mã truy cập phụ huynh",
  adultTokenHelp: "Mã chỉ giữ trong phiên đang mở.",
  adultUploadIdle: "Thêm ảnh thú cưng hoặc đồ chơi của bé",
  adultUploadBusy: "Đang thêm ảnh…",
  adultUploadSpec: "JPEG, PNG hoặc WebP · tối đa 10 MB",
  adultUploadPrivacy: "Ảnh chỉ lưu riêng tư cho gia đình bạn. Hãy dùng ảnh thú cưng hoặc đồ chơi dễ thương nhé.",
  adultDemoNotice: "",
  adultBatchLabel: "Chọn ảnh để mở truyện",
  adultBatchDemoCta: "Mở sách truyện phù hợp",
  adultBatchLiveCta: (count) => `Tạo ${count || ""} cuốn sách`,
  adultBatchHint: "Chọn một bức ảnh để mở ra thế giới cổ tích tương ứng.",
  adultOpenCurrentInspect: "",
  adultSystemSummary: "",
  adultModeLabel: "",
  adultKeysNote: "",
  adultRecentJob: "",
  inspectorModalTitle: "",
  inspectorDemoBanner: () => "",
  inspectorR2Banner: "",
  inspectorScanTitle: "",
  inspectorScanDemoReason: "",
  inspectorScanLiveConf: () => "",
  inspectorStructureTitle: "",
  inspectorStructureValue: "",
  inspectorStructureAreas: () => "",
  inspectorAudioTitle: "",
  inspectorAudioValue: () => "",
  inspectorTabOverview: "",
  inspectorTabPrompts: "",
  inspectorTabQuality: "",
  inspectorTabEvents: "",
  inspectorQualitySummary: "",
  inspectorQualityEmpty: "",
  inspectorQualityRow: () => "",
  inspectorViewReport: "",
  inspectorBackTranslationRow: () => "",
  inspectorViewDiff: "",
  inspectorTimingNote: () => "",
  inspectorPromptsTitle: "",
  inspectorEventsTitle: "",
  inspectorArtifactsTitle: "",
  inspectorDownloadZip: "",
  inspectorStandaloneViewer: "",
  loadingGarden: "Đang mở khu vườn…",
  loadingCheckDemo: "Đang chuẩn bị trang truyện…",
  loadingBook: "Đang mở sân khấu truyện…",
  loadingSubDemo: "Câu chuyện và giọng kể đang sẵn sàng cho bé.",
  closeLabel: "Đóng",
  dismissToast: "Đóng thông báo",
  jobTitleWorking: "Đang tạo cuốn sách",
  jobTitleDone: "Kết quả cuốn sách",
  jobHeadingWaitError: "Chưa nhận được tiến trình",
  jobHeadingReady: "Cuốn sách đã sẵn sàng",
  jobHeadingUnknown: "Một người bạn mới lạ quá!",
  jobHeadingFailed: "Cuốn sách chưa hoàn tất",
  jobHeadingBuilding: "Cuốn sách đang mở ra…",
  jobReturnReady: "Xem kết quả cuốn sách",
  jobReturnBuilding: "Quay lại cuốn sách đang chuẩn bị",
  jobBackGarden: "Về khu vườn",
  jobOpenBook: "Mở cuốn sách",
  jobRetry: "Thử lại từ bước đã lưu",
  jobRecheckPoll: "Kiểm tra tiến trình lại",
  stages: {
    scan: "Đang làm quen với bạn nhỏ",
    character: "Đang vẽ người bạn của bé",
    story: "Đang viết một cuộc phiêu lưu",
    animation: "Đang thêm những cử chỉ đáng yêu",
    audio: "Đang chuẩn bị giọng kể",
    complete: "Cuốn sách đã sẵn sàng",
  },
  errors: {
    network: "Chưa kết nối được với khu vườn. Kiểm tra ứng dụng đang chạy rồi thử lại nhé.",
    unauthorized: "Cần mã truy cập người lớn. Nhập mã trong mục Người lớn rồi thử lại.",
    forbidden: "Yêu cầu chưa được cho phép. Hãy mở ứng dụng từ địa chỉ cục bộ và thử lại.",
    notFound: "Nội dung này không còn sẵn. Tải lại tủ sách để chọn một cuốn khác nhé.",
    tooLargePixels: "Ảnh quá lớn. Chọn ảnh không quá 24 megapixel nhé.",
    tooLargeBytes: "Ảnh quá lớn. Chọn ảnh không quá 10 MB nhé.",
    rateLimited: "Khu vườn đang có nhiều yêu cầu. Đợi một chút rồi thử lại nhé.",
    unavailable: "Chức năng tạo truyện chưa sẵn sàng. Người lớn có thể kiểm tra cấu hình hoặc mở sách mẫu.",
    badImage: "Chưa đọc được ảnh này. Hãy chọn một ảnh JPEG, PNG hoặc WebP hợp lệ.",
    unknownPhoto: "Ảnh này chưa có sẵn. Tải lại danh sách rồi chọn ảnh khác nhé.",
    generic: "Chưa hoàn tất yêu cầu. Dữ liệu đã lưu vẫn được giữ; hãy thử lại nhé.",
    reloadGarden: "Tải lại khu vườn",
    reopenBook: "Thử mở lại sách",
    recheckDemo: "Kiểm tra lại sách mẫu",
    retryJob: "Thử tạo lại",
  },
  welcomeBadge: "CÁNH CỔNG ĐOM ĐÓM",
  welcomeTitle: "Chào bạn nhỏ đến với Khu Vườn Đom Đóm!",
  welcomeSubtitle: "Cho các bạn thú biết tên và tuổi của bé để cùng mở khóa chuyến phiêu lưu đầu tiên nhé.",
  welcomeNameLabel: "Tên gọi của bé",
  welcomeNamePlaceholder: "Ví dụ: Bông, Sóc, Minh Anh…",
  welcomeAgeLabel: "Năm nay bé mấy tuổi rồi?",
  welcomeAgeUnit: "tuổi",
  welcomeContinueScan: "Chụp hoặc gửi ảnh bạn thú",
  welcomeSkipGarden: "Vào thẳng khu vườn",
  scanStepEyebrow: "KÍNH LÚP ĐOM ĐÓM · BƯỚC 2",
  scanTitle: "Gửi ảnh người bạn nhỏ mà bé muốn nghe kể",
  scanSubtitle: "Chụp ảnh bằng camera, tải ảnh lên hoặc chạm một bức ảnh bên dưới — đom đóm sẽ nhận ra loài vật & màu sắc ngay!",
  scanCameraBtn: "Mở máy ảnh chụp ngay",
  scanCaptureBtn: "Chụp ảnh này",
  scanCancelCameraBtn: "Đóng máy ảnh",
  scanUploadBtn: "Chọn ảnh từ máy",
  scanQuickTitle: "Hoặc chạm chọn nhanh một bức ảnh mẫu để thử tài đom đóm:",
  scanUnknownSampleTag: "Thử loài lạ",
  scanScanning: "Đom đóm đang soi kỹ từng nét dễ thương…",
  scanResultSpecies: "Loài vật nhận ra",
  scanResultColor: "Màu sắc nổi bật",
  scanResultConfidence: "Độ chắc chắn",
  scanMatchCta: (name) => `Mở ngay truyện của ${name}`,
  scanOpenGardenFriendBtn: (name) => `Vào vườn thăm ${name}`,
  scanUnknownTitle: "Ồ! Một người bạn lạ từ phương xa",
  scanUnknownBody: "Khu vườn hiện có 5 bạn: Thỏ Mimi, Mèo Nori, Chó Bobo, Vịt Lulu và Rùa Tilo. Bé thử chụp ảnh một trong 5 bạn ấy hoặc vào vườn làm quen nhé!",
  scanRetryBtn: "Chụp hoặc thử ảnh khác",
  scanGoGardenBtn: "Vào Khu Vườn Đom Đóm",
  scanLiveTag: "Nhận diện AI trực tiếp",
  scanFixtureTag: "Ảnh kiểm chuẩn khu vườn",
  scanNoCameraError: "Chưa mở được máy ảnh trên thiết bị này. Bé có thể chọn ảnh từ máy hoặc chạm ảnh mẫu bên dưới nhé!",
  scanEditProfileBtn: "Đổi tên & tuổi",
  speciesLabels: {
    rabbit: "Thỏ",
    cat: "Mèo",
    dog: "Chó",
    duck: "Vịt",
    turtle: "Rùa",
    unknown: "Bạn lạ ngoài vườn",
  },
  colorLabels: {
    white: "Trắng tinh",
    black: "Đen mun",
    brown: "Nâu ấm",
    orange: "Cam rực rỡ",
    yellow: "Vàng tươi",
  },
};

const EN: TranslationBundle = {
  brandTitle: "Firefly Garden",
  brandSubtitle: "STORYBOOK GARDEN",
  skipToContent: "Skip to content",
  navAria: "Main navigation",
  navGarden: "Garden",
  navScan: "New story",
  navShelf: "My Bookshelf",
  navVoiceStudio: "Voice Studio",
  childProfileBadge: (name, age) => `${name} · Age ${age}`,
  languageAria: "Choose language",
  soundOnAria: "Turn off spoken guidance",
  soundOffAria: "Turn on spoken guidance",
  bedtimeOnAria: "Turn off bedtime mode",
  bedtimeOffAria: "Turn on bedtime mode",
  bedtimeShort: "Bedtime",
  adultButton: "Grown-ups",
  adultAria: "For grown-ups",
  footerTagline: "Every story page leaves a little magic.",
  footerInspect: "Technical Inspector",
  introEyebrow: "WELCOME TO FIREFLY GARDEN",
  introModalTitle: "Welcome to Firefly Garden",
  introSlides: [
    {
      title: "An enchanted little garden…",
      body: "In Firefly Garden, every animal friend has a cozy story and a gentle spark to share.",
    },
    {
      title: "Five friends, five gentle gifts.",
      body: "Courage, curiosity, kindness, creativity, and perseverance. Together, small steps make magic.",
    },
    {
      title: "Your adventure is waiting.",
      body: "Tap an animal friend to hear their own greeting and explore interactive story worlds together.",
    },
  ],
  introSkip: "Skip",
  introNext: "Next",
  introEnter: "Step into Firefly Garden",
  gardenTitle: "Who shall we explore with today?",
  gardenTitleNamed: (name) => `Hi ${name}, who shall we explore with today?`,
  gardenSubtitle: "Tap a friend to meet them, hear their personal greeting, or open their story.",
  gardenSelectFriend: "Choose an animal friend",
  gardenFriendHint: "Tap any friend you would like to chat with!",
  gardenHideGuide: "Hide hint",
  gardenDemoNote: "",
  gardenBooksButton: "Bookshelf & Memories",
  gardenScanButton: "Scan an Animal Photo",
  gardenPlayGreeting: "Hear greeting",
  gardenStopGreeting: "Stop greeting",
  gardenOpenStory: "Watch & Listen",
  gardenGreetingNotice: "Personal character greeting · Native voice",
  gardenStudioVoiceLink: "Try character voices",
  gardenReadyDemo: "Interactive 4-language story",
  gardenUnavailableDemo: "Storybook ready",
  gardenReadyLive: "Create story from selected photo",
  sparkLabel: (count) => `${count} ${count === 1 ? "spark" : "sparks"}`,
  friendChooseAria: (species, name) => `Meet and choose ${species} ${name}`,
  photoPreparing: "That friend's photo is still getting ready. Try another friend!",
  shelfBack: "Back to garden",
  shelfTitle: "My Bookshelf",
  shelfSubtitle: "Finish a story to bloom a gentle flower in your memory garden.",
  shelfMemoryGarden: "Memory Garden",
  shelfMemoryEmpty: "Watch or listen through any story to plant your very first flower.",
  shelfMemoryHint: (count) => `${count} memory ${count === 1 ? "flower" : "flowers"} planted from finished stories.`,
  shelfFilterAll: "All friends",
  shelfFavoritesOnly: "Favorites",
  shelfSpecies: { rabbit: "Rabbit", cat: "Cat", dog: "Dog", duck: "Duck", turtle: "Turtle" },
  shelfEmptyTitle: "Let's open your first storybook!",
  shelfEmptyCta: "Choose a friend",
  shelfPagesMeta: (pages, langs) => `${pages} scenes · ${langs} languages`,
  shelfResumePage: (page) => `Continue scene ${page}`,
  shelfCompletedBadge: "Finished",
  shelfEpicBadge: "Epic 30-Page Story · 5 Friends",
  shelfAllStarsLine: "All 5 Friends · Mimi, Nori, Bobo, Lulu & Tilo",
  shelfFavAdd: "Add to favorites",
  shelfFavRemove: "Remove favorite",
  readerBack: "Garden",
  readerInspect: "",
  readerParts: {
    beginning: "Beginning",
    problem: "A Little Surprise",
    solution: "Working Together",
    happy_ending: "Happy Ending",
    chapter_1: "Chapter 1: Courage (Rabbit Mimi)",
    chapter_2: "Chapter 2: Curiosity (Cat Nori)",
    chapter_3: "Chapter 3: Kindness (Dog Bobo)",
    chapter_4: "Chapter 4: Creativity (Duck Lulu)",
    chapter_5: "Chapter 5: Perseverance (Turtle Tilo)",
  },
  readerPlay: "Watch & Listen",
  readerPause: "Pause Video",
  readerLoading: "Opening…",
  readerReplay: "Replay scene",
  readerPrev: "Previous scene",
  readerNext: "Next scene",
  readerPageSelect: "Choose scene",
  readerPageAria: (num) => `Scene ${num}`,
  readerAutoTurn: "Auto-play next scene",
  readerHighlightWords: "Sync captions with voice",
  readerHighlightUnavailable: "Sync captions with voice",
  readerSpeedLabel: "Voice pace",
  readerAmbienceToggle: "Garden ambience",
  readerSleepStopToggle: "Pause softly after ending",
  readerJourneyTitle: "Their garden path",
  readerListenHint: "Tap to watch & listen to this animated storybook!",
  readerReloadAudio: "Reload voice",
  readerVideoWatchBtn: "Play Story Video",
  readerVideoPlaying: "Now Playing",
  readerVideoTheater: "Theater view",
  readerVideoExitTheater: "Exit theater",
  readerVoiceLangBadge: "Warm English storytelling voice",
  readerAudioWait: "Your device needs a tap to start audio. Try again!",
  readerAudioError: "Audio could not load. You can still watch every animated scene and read along.",
  readerNoSpeech: "No speech voice available on this device, but you can read every scene together.",
  readerSceneCaptionFull: "Animated fairy-tale stage",
  readerSceneCaptionIllustration: "Storybook illustration",
  readerSceneCaptionPortrait: "Animated two-friend woodland stage",
  readerHowDrawn: "How your friend was drawn",
  readerHowDrawnSteps: ["Your photo", "2.5D painting", "3D friend"],
  readerSceneCaptionSingle: "Character portrait",
  readerPipPlay: "Watch Pip tie the loop",
  readerPipPause: "Pause action",
  readerPipStatic: "Calm still",
  readerPipAriaPlay: "Replay Pip's vine-tying action",
  readerPipAriaPause: "Pause Pip's action",
  readerLearningTitle: "Discover on this scene",
  readerHotspotsLabel: "Tap the picture",
  readerReflectLabel: "Think & Discover",
  readerVocabLabel: "Word Garden",
  readerVocabEmpty: "Story words for this scene appear below.",
  readerReflectSkip: "Maybe later",
  readerReflectAck: "What a thoughtful idea!",
  readerHotspotEmpty: "Tap a character or prop in the scene to learn more.",
  readerTalkTogether: "Let friends chat!",
  readerTapFriendHint: "Tap either friend on the animated stage to see them talk together!",
  readerProgressSaved: (page) => `Saved at scene ${page}`,
  completionModalTitle: "A flower just bloomed",
  completionHeading: "A memory flower bloomed for you!",
  completionBody: "This adventure now lives gently inside your Memory Garden.",
  completionGoShelf: "Visit Memory Garden",
  completionMeetAnother: "Meet another friend",
  demoModalTitle: "Choose a storybook",
  demoHeading: "Choose a ready storybook",
  demoLead: "Pick a story adventure to watch and listen in four languages.",
  demoMatchFound: "Pick a ready story below to start watching.",
  demoMatchMissing: "Pick one of your animal friends below to open their story right away!",
  demoOpenBook: (name) => `Open ${name}'s story`,
  demoNoneFound: "No storybooks were found right now.",
  demoRecheck: "Refresh storybooks",
  adultModalTitle: "Parent & Family Corner",
  adultHeading: "Customize your child's story world",
  adultLead: "Choose story language, gentle garden ambience, and add family photos.",
  adultTabFamily: "Family",
  adultTabTechnical: "",
  adultLanguageLabel: "Story & voice language",
  adultGuideVoiceToggle: "Spoken guidance cues",
  adultCharacterVoiceToggle: "Prefer unique character voices",
  adultAmbienceToggle: "Gentle woodland ambience (brook & breeze)",
  adultAmbienceVolume: "Ambience volume",
  adultSfxToggle: "Soft page turn & bloom chimes",
  adultBedtimeDefault: "Calm dimmed bedtime theme",
  adultVoicesLink: "Preview character voices",
  adultVoiceStudioLink: "Open Character Voice Studio",
  adultTokenLabel: "Parent access code",
  adultTokenHelp: "Kept only in memory for this session.",
  adultUploadIdle: "Upload a pet or toy photo",
  adultUploadBusy: "Adding photo…",
  adultUploadSpec: "JPEG, PNG, or WebP · up to 10 MB",
  adultUploadPrivacy: "Photos stay private on your device server. Use pet or toy photos.",
  adultDemoNotice: "",
  adultBatchLabel: "Select a photo to open a story",
  adultBatchDemoCta: "Open matching storybook",
  adultBatchLiveCta: (count) => `Create ${count || ""} ${count === 1 ? "book" : "books"}`,
  adultBatchHint: "Pick a cute animal photo to start a storybook adventure.",
  adultOpenCurrentInspect: "",
  adultSystemSummary: "",
  adultModeLabel: "",
  adultKeysNote: "",
  adultRecentJob: "",
  inspectorModalTitle: "",
  inspectorDemoBanner: () => "",
  inspectorR2Banner: "",
  inspectorScanTitle: "",
  inspectorScanDemoReason: "",
  inspectorScanLiveConf: () => "",
  inspectorStructureTitle: "",
  inspectorStructureValue: "",
  inspectorStructureAreas: () => "",
  inspectorAudioTitle: "",
  inspectorAudioValue: () => "",
  inspectorTabOverview: "",
  inspectorTabPrompts: "",
  inspectorTabQuality: "",
  inspectorTabEvents: "",
  inspectorQualitySummary: "",
  inspectorQualityEmpty: "",
  inspectorQualityRow: () => "",
  inspectorViewReport: "",
  inspectorBackTranslationRow: () => "",
  inspectorViewDiff: "",
  inspectorTimingNote: () => "",
  inspectorPromptsTitle: "",
  inspectorEventsTitle: "",
  inspectorArtifactsTitle: "",
  inspectorDownloadZip: "",
  inspectorStandaloneViewer: "",
  loadingGarden: "Opening Firefly Garden…",
  loadingCheckDemo: "Preparing your story…",
  loadingBook: "Opening story theater…",
  loadingSubDemo: "Your animated storybook is opening.",
  closeLabel: "Close",
  dismissToast: "Dismiss message",
  jobTitleWorking: "Preparing storybook",
  jobTitleDone: "Storybook result",
  jobHeadingWaitError: "Progress paused",
  jobHeadingReady: "Storybook is ready",
  jobHeadingUnknown: "What an unfamiliar friend!",
  jobHeadingFailed: "Book could not finish",
  jobHeadingBuilding: "Opening your story…",
  jobReturnReady: "View book result",
  jobReturnBuilding: "Return to preparing book",
  jobBackGarden: "Back to garden",
  jobOpenBook: "Open storybook",
  jobRetry: "Resume from checkpoint",
  jobRecheckPoll: "Check progress again",
  stages: {
    scan: "Getting to know your photo",
    character: "Drawing your animal friend",
    story: "Writing a gentle adventure",
    animation: "Adding expressive poses",
    audio: "Preparing multilingual narration",
    complete: "Your storybook is ready",
  },
  errors: {
    network: "Could not reach Firefly Garden server. Please check the server and try again.",
    unauthorized: "Adult access token required. Enter it under Grown-ups and retry.",
    forbidden: "Action not allowed from this origin. Open the app locally and retry.",
    notFound: "That book or file is unavailable. Refresh your bookshelf to pick another.",
    tooLargePixels: "Image exceeds 24 megapixels. Please pick a smaller photo.",
    tooLargeBytes: "Image exceeds 10 MB. Please pick a smaller photo.",
    rateLimited: "Too many requests right now. Wait a moment and try again.",
    unavailable: "Live generation is unavailable right now. Check settings or open a demo book.",
    badImage: "Could not read that image. Upload a valid JPEG, PNG, or WebP file.",
    unknownPhoto: "Photo not found. Refresh the list and pick another photo.",
    generic: "Could not finish that request. Saved progress is preserved.",
    reloadGarden: "Reload garden",
    reopenBook: "Try reopening book",
    recheckDemo: "Recheck demo books",
    retryJob: "Retry",
  },
  welcomeBadge: "FIREFLY GATE",
  welcomeTitle: "Welcome to Firefly Garden!",
  welcomeSubtitle: "Tell the woodland friends your name and age so they can open your very first story adventure.",
  welcomeNameLabel: "Your name or nickname",
  welcomeNamePlaceholder: "e.g., Lily, Leo, Sunny…",
  welcomeAgeLabel: "How old are you?",
  welcomeAgeUnit: "years old",
  welcomeContinueScan: "Take or upload an animal photo",
  welcomeSkipGarden: "Go straight to the garden",
  scanStepEyebrow: "FIREFLY LENS · STEP 2",
  scanTitle: "Show us which animal friend you want to hear about",
  scanSubtitle: "Use your camera, pick a photo, or tap a sample card below — the fireflies will spot the species and color right away!",
  scanCameraBtn: "Open Camera",
  scanCaptureBtn: "Snap Photo",
  scanCancelCameraBtn: "Close Camera",
  scanUploadBtn: "Upload Photo",
  scanQuickTitle: "Or tap a sample photo to test the firefly vision lens:",
  scanUnknownSampleTag: "Try unknown",
  scanScanning: "The fireflies are gently looking at your photo…",
  scanResultSpecies: "Species found",
  scanResultColor: "Main color",
  scanResultConfidence: "Match confidence",
  scanMatchCta: (name) => `Open ${name}'s Story Now`,
  scanOpenGardenFriendBtn: (name) => `Visit ${name} in Garden`,
  scanUnknownTitle: "Oh! A visitor from far away",
  scanUnknownBody: "Firefly Garden holds stories for Rabbit Mimi, Cat Nori, Dog Bobo, Duck Lulu, and Turtle Tilo. Try one of these five friends or explore the garden!",
  scanRetryBtn: "Try another photo",
  scanGoGardenBtn: "Explore Firefly Garden",
  scanLiveTag: "Live AI Vision",
  scanFixtureTag: "Garden Sample Benchmark",
  scanNoCameraError: "Could not open camera on this device. Please upload an image or pick a sample photo below.",
  scanEditProfileBtn: "Change name & age",
  speciesLabels: {
    rabbit: "Rabbit",
    cat: "Cat",
    dog: "Dog",
    duck: "Duck",
    turtle: "Turtle",
    unknown: "Unknown visitor",
  },
  colorLabels: {
    white: "Pure white",
    black: "Midnight black",
    brown: "Warm brown",
    orange: "Bright orange",
    yellow: "Sunny yellow",
  },
};

const FR: TranslationBundle = {
  ...EN,
  brandTitle: "Firefly Garden",
  brandSubtitle: "JARDIN DES HISTOIRES",
  skipToContent: "Aller au contenu",
  navAria: "Navigation principale",
  navGarden: "Jardin",
  navScan: "Créer un conte",
  navShelf: "Bibliothèque",
  navVoiceStudio: "Studio vocal",
  childProfileBadge: (name, age) => `${name} · ${age} ans`,
  languageAria: "Choisir la langue",
  soundOnAria: "Couper le guide vocal",
  soundOffAria: "Activer le guide vocal",
  bedtimeOnAria: "Désactiver le mode nuit",
  bedtimeOffAria: "Activer le mode nuit",
  bedtimeShort: "Soir",
  adultButton: "Adultes",
  adultAria: "Espace adultes",
  footerTagline: "Chaque page laisse un petit souvenir magique.",
  footerInspect: "Inspecteur technique",
  introEyebrow: "BIENVENUE À FIREFLY GARDEN",
  introModalTitle: "Bienvenue à Firefly Garden",
  introSlides: [
    {
      title: "Un petit jardin enchanté…",
      body: "Dans Firefly Garden, chaque ami animal a une belle qualité et un doux conte à partager.",
    },
    {
      title: "Cinq amis, cinq trésors.",
      body: "Courage, curiosité, gentillesse, créativité et persévérance. Ensemble, les petits pas font des merveilles.",
    },
    {
      title: "L'aventure t'attend.",
      body: "Touche un ami pour écouter son propre bonjour et explorer de merveilleux paysages ensemble.",
    },
  ],
  introSkip: "Passer",
  introNext: "Suivant",
  introEnter: "Entrer dans Firefly Garden",
  gardenTitle: "Avec qui partons-nous aujourd’hui ?",
  gardenTitleNamed: (name) => `Coucou ${name}, avec qui partons-nous aujourd’hui ?`,
  gardenSubtitle: "Touche un ami pour écouter son bonjour ou ouvrir son histoire.",
  gardenSelectFriend: "Choisir un ami",
  gardenFriendHint: "Touche l’ami que tu veux rencontrer !",
  gardenHideGuide: "Masquer l’aide",
  gardenDemoNote: "",
  gardenBooksButton: "Bibliothèque & Souvenirs",
  gardenScanButton: "Scanner un animal",
  gardenPlayGreeting: "Écouter bonjour",
  gardenStopGreeting: "Arrêter",
  gardenOpenStory: "Regarder & Écouter",
  gardenGreetingNotice: "Salut personnel · Voix française naturelle",
  gardenStudioVoiceLink: "Essayer les voix des amis",
  gardenReadyDemo: "Conte interactif en 4 langues",
  sparkLabel: (count) => `${count} ${count === 1 ? "étincelle" : "étincelles"}`,
  shelfBack: "Retour au jardin",
  shelfTitle: "Ma Bibliothèque",
  shelfSubtitle: "Termine une histoire pour faire éclore une fleur souvenir.",
  shelfMemoryGarden: "Jardin des Souvenirs",
  shelfMemoryEmpty: "Termine une histoire pour planter ta première fleur.",
  shelfFilterAll: "Tous les amis",
  shelfFavoritesOnly: "Favoris",
  shelfSpecies: { rabbit: "Lapin", cat: "Chat", dog: "Chien", duck: "Canard", turtle: "Tortue" },
  shelfPagesMeta: (pages, langs) => `${pages} scènes · ${langs} langues`,
  shelfResumePage: (page) => `Reprendre scène ${page}`,
  shelfCompletedBadge: "Terminé",
  shelfEpicBadge: "Épopée 30 Scènes · 5 Amis",
  shelfAllStarsLine: "Les 5 Amis · Mimi, Nori, Bobo, Lulu & Tilo",
  readerBack: "Jardin",
  readerInspect: "",
  readerParts: {
    beginning: "Début",
    problem: "Une surprise",
    solution: "Ensemble",
    happy_ending: "Fin heureuse",
    chapter_1: "Chapitre 1 : Courage (Lapine Mimi)",
    chapter_2: "Chapitre 2 : Curiosité (Chat Nori)",
    chapter_3: "Chapitre 3 : Gentillesse (Chien Bobo)",
    chapter_4: "Chapitre 4 : Créativité (Cane Lulu)",
    chapter_5: "Chapitre 5 : Persévérance (Tortue Tilo)",
  },
  readerPlay: "Regarder & Écouter",
  readerPause: "Pause vidéo",
  readerLoading: "Chargement…",
  readerReplay: "Revoir la scène",
  readerPrev: "Scène précédente",
  readerNext: "Scène suivante",
  readerAutoTurn: "Enchaîner comme un film",
  readerHighlightWords: "Sous-titres synchronisés",
  readerHighlightUnavailable: "Sous-titres synchronisés",
  readerSpeedLabel: "Vitesse",
  readerAmbienceToggle: "Ambiance du jardin",
  readerSleepStopToggle: "Pause douce à la fin",
  readerJourneyTitle: "Leur parcours",
  readerListenHint: "Touche ici pour regarder le conte animé !",
  readerVideoWatchBtn: "Lancer la vidéo",
  readerVideoPlaying: "Lecture vidéo",
  readerVideoTheater: "Mode cinéma",
  readerVideoExitTheater: "Réduire",
  readerVoiceLangBadge: "Voix française douce",
  readerSceneCaptionFull: "Scène animée féerique",
  readerSceneCaptionPortrait: "Scène animée des deux amis",
  readerHowDrawn: "Comment ton ami a été dessiné",
  readerHowDrawnSteps: ["Ta photo", "Peinture 2.5D", "Ami en 3D"],
  readerSceneCaptionIllustration: "Illustration du conte",
  readerSceneCaptionSingle: "Personnage du conte",
  readerTalkTogether: "Faire discuter les amis",
  readerTapFriendHint: "Touche un personnage sur l’écran pour qu’ils se parlent !",
  readerLearningTitle: "Découvrir sur cette scène",
  readerHotspotsLabel: "Toucher l’image",
  readerReflectLabel: "Réfléchir ensemble",
  readerVocabLabel: "Jardin des mots",
  readerReflectSkip: "Plus tard",
  readerReflectAck: "Quelle belle idée !",
  completionModalTitle: "Une fleur vient d’éclore",
  completionHeading: "Une fleur souvenir a fleuri pour toi !",
  completionBody: "Cette histoire a maintenant sa petite place dans ton Jardin des Souvenirs.",
  completionGoShelf: "Voir mes souvenirs",
  completionMeetAnother: "Rencontrer un autre ami",
  adultModalTitle: "Espace parents",
  adultTabFamily: "Famille",
  adultTabTechnical: "",
  adultLanguageLabel: "Langue du récit et des voix",
  closeLabel: "Fermer",
  welcomeBadge: "PORTAIL DES LUCIOLES",
  welcomeTitle: "Bienvenue dans Firefly Garden !",
  welcomeSubtitle: "Dis-nous ton prénom et ton âge pour débloquer ton premier conte illustré.",
  welcomeNameLabel: "Ton prénom",
  welcomeNamePlaceholder: "Ex. : Léa, Léo, Camille…",
  welcomeAgeLabel: "Quel âge as-tu ?",
  welcomeAgeUnit: "ans",
  welcomeContinueScan: "Prendre ou envoyer une photo d’animal",
  welcomeSkipGarden: "Aller directement au jardin",
  scanStepEyebrow: "LOUPE DES LUCIOLES · ÉTAPE 2",
  scanTitle: "Montre-nous l’ami animal que tu veux écouter",
  scanSubtitle: "Utilise la caméra, importe une photo ou touche un exemple ci-dessous.",
  scanCameraBtn: "Ouvrir la caméra",
  scanCaptureBtn: "Prendre la photo",
  scanCancelCameraBtn: "Fermer la caméra",
  scanUploadBtn: "Choisir une photo",
  scanQuickTitle: "Ou touche une photo d’exemple :",
  scanUnknownSampleTag: "Tester inconnu",
  scanScanning: "Les lucioles observent doucement ta photo…",
  scanResultSpecies: "Espèce détectée",
  scanResultColor: "Couleur principale",
  scanResultConfidence: "Confiance",
  scanMatchCta: (name) => `Ouvrir l’histoire de ${name}`,
  scanOpenGardenFriendBtn: (name) => `Voir ${name} au jardin`,
  scanUnknownTitle: "Oh ! Un ami inconnu venu de loin",
  scanUnknownBody: "Le jardin abrite Mimi (lapine), Nori (chat), Bobo (chien), Lulu (cane) et Tilo (tortue). Essaie un de ces cinq amis ou visite le jardin !",
  scanRetryBtn: "Essayer une autre photo",
  scanGoGardenBtn: "Entrer dans le jardin",
  scanLiveTag: "Vision IA en direct",
  scanFixtureTag: "Échantillon du jardin",
  scanNoCameraError: "Impossible d’ouvrir la caméra ici. Importe une photo ou choisis un exemple ci-dessous.",
  scanEditProfileBtn: "Changer prénom & âge",
  speciesLabels: {
    rabbit: "Lapin",
    cat: "Chat",
    dog: "Chien",
    duck: "Canard",
    turtle: "Tortue",
    unknown: "Visiteur inconnu",
  },
  colorLabels: {
    white: "Blanc pur",
    black: "Noir nuit",
    brown: "Brun chaud",
    orange: "Orange vif",
    yellow: "Jaune doré",
  },
};

const ES: TranslationBundle = {
  ...EN,
  brandTitle: "Firefly Garden",
  brandSubtitle: "JARDÍN DE CUENTOS",
  skipToContent: "Ir al contenido",
  navAria: "Navegación principal",
  navGarden: "Jardín",
  navScan: "Nuevo cuento",
  navShelf: "Mi Biblioteca",
  navVoiceStudio: "Estudio de Voz",
  childProfileBadge: (name, age) => `${name} · ${age} años`,
  languageAria: "Elegir idioma",
  soundOnAria: "Silenciar guía hablada",
  soundOffAria: "Activar guía hablada",
  bedtimeOnAria: "Salir del modo noche",
  bedtimeOffAria: "Activar modo noche",
  bedtimeShort: "Noche",
  adultButton: "Adultos",
  adultAria: "Para adultos",
  footerTagline: "Cada página deja una pequeña chispa mágica.",
  footerInspect: "Inspector técnico",
  introEyebrow: "BIENVENIDOS A FIREFLY GARDEN",
  introModalTitle: "Bienvenidos a Firefly Garden",
  introSlides: [
    {
      title: "Un pequeño jardín encantado…",
      body: "En Firefly Garden, cada amigo animal tiene un cuento tierno y un don especial para compartir.",
    },
    {
      title: "Cinco amigos, cinco valores.",
      body: "Valentía, curiosidad, amabilidad, creatividad y perseverancia. Juntos, los pasos pequeños crean magia.",
    },
    {
      title: "La aventura te espera.",
      body: "Toca a un amigo para oír su saludo propio y explorar juntos mágicos escenarios ilustrados.",
    },
  ],
  introSkip: "Saltar",
  introNext: "Siguiente",
  introEnter: "Entrar a Firefly Garden",
  gardenTitle: "¿Con quién exploramos hoy?",
  gardenTitleNamed: (name) => `¡Hola ${name}! ¿Con quién exploramos hoy?`,
  gardenSubtitle: "Toca a un amigo para oír su saludo propio o abrir su cuento.",
  gardenSelectFriend: "Elige un amigo",
  gardenFriendHint: "¡Toca al amigo que quieras conocer!",
  gardenHideGuide: "Ocultar ayuda",
  gardenDemoNote: "",
  gardenBooksButton: "Biblioteca y Recuerdos",
  gardenScanButton: "Escanear un animal",
  gardenPlayGreeting: "Oír saludo",
  gardenStopGreeting: "Detener",
  gardenOpenStory: "Ver y Escuchar",
  gardenGreetingNotice: "Saludo personal · Voz española natural",
  gardenStudioVoiceLink: "Probar voces de los amigos",
  gardenReadyDemo: "Cuento interactivo en 4 idiomas",
  sparkLabel: (count) => `${count} ${count === 1 ? "chispa" : "chispas"}`,
  shelfBack: "Volver al jardín",
  shelfTitle: "Mi Biblioteca",
  shelfSubtitle: "Termina un cuento para plantar una flor en tu jardín de recuerdos.",
  shelfMemoryGarden: "Jardín de Recuerdos",
  shelfMemoryEmpty: "Mira o escucha un cuento completo para plantar tu primera flor.",
  shelfFilterAll: "Todos",
  shelfFavoritesOnly: "Favoritos",
  shelfSpecies: { rabbit: "Conejo", cat: "Gato", dog: "Perro", duck: "Pato", turtle: "Tortuga" },
  shelfPagesMeta: (pages, langs) => `${pages} escenas · ${langs} idiomas`,
  shelfResumePage: (page) => `Seguir en escena ${page}`,
  shelfCompletedBadge: "Completado",
  shelfEpicBadge: "Gran Aventura · 30 Escenas",
  shelfAllStarsLine: "Los 5 Amigos · Mimi, Nori, Bobo, Lulu y Tilo",
  readerBack: "Jardín",
  readerInspect: "",
  readerParts: {
    beginning: "Inicio",
    problem: "Una sorpresa",
    solution: "Juntos",
    happy_ending: "Final feliz",
    chapter_1: "Capítulo 1: Valor (Conejita Mimi)",
    chapter_2: "Capítulo 2: Curiosidad (Gato Nori)",
    chapter_3: "Capítulo 3: Bondad (Perrito Bobo)",
    chapter_4: "Capítulo 4: Creatividad (Patita Lulu)",
    chapter_5: "Capítulo 5: Constancia (Tortuga Tilo)",
  },
  readerPlay: "Ver y Escuchar",
  readerPause: "Pausar video",
  readerLoading: "Cargando…",
  readerReplay: "Repetir escena",
  readerPrev: "Escena anterior",
  readerNext: "Escena siguiente",
  readerAutoTurn: "Continuar como película",
  readerHighlightWords: "Subtítulos sincronizados",
  readerHighlightUnavailable: "Subtítulos sincronizados",
  readerSpeedLabel: "Velocidad",
  readerAmbienceToggle: "Ambiente del jardín",
  readerSleepStopToggle: "Pausar suave al terminar",
  readerJourneyTitle: "Su camino",
  readerListenHint: "¡Toca aquí para ver y escuchar tu cuento animado!",
  readerVideoWatchBtn: "Reproducir cuento",
  readerVideoPlaying: "Reproduciendo",
  readerVideoTheater: "Modo cine",
  readerVideoExitTheater: "Salir del cine",
  readerVoiceLangBadge: "Voz española cálida",
  readerSceneCaptionFull: "Escena animada mágica",
  readerSceneCaptionPortrait: "Escenario animado de dos amigos",
  readerHowDrawn: "Cómo se dibujó tu amigo",
  readerHowDrawnSteps: ["Tu foto", "Pintura 2.5D", "Amigo en 3D"],
  readerSceneCaptionIllustration: "Ilustración del cuento",
  readerSceneCaptionSingle: "Personaje del cuento",
  readerTalkTogether: "¡Que hablen los amigos!",
  readerTapFriendHint: "¡Toca a cualquiera de los dos amigos en pantalla para verlos conversar!",
  readerLearningTitle: "Descubre en esta escena",
  readerHotspotsLabel: "Toca la escena",
  readerReflectLabel: "Piensa y descubre",
  readerVocabLabel: "Jardín de palabras",
  readerReflectSkip: "Luego",
  readerReflectAck: "¡Qué buena idea!",
  completionModalTitle: "Floreció una flor",
  completionHeading: "¡Floreció una flor de recuerdo para ti!",
  completionBody: "Esta aventura ya guarda su rinconcito en tu Jardín de Recuerdos.",
  completionGoShelf: "Ir a mis recuerdos",
  completionMeetAnother: "Conocer a otro amigo",
  adultModalTitle: "Zona familiar",
  adultTabFamily: "Familia",
  adultTabTechnical: "",
  adultLanguageLabel: "Idioma del cuento y las voces",
  closeLabel: "Cerrar",
  welcomeBadge: "PUERTA DE LAS LUCIÉRNAGAS",
  welcomeTitle: "¡Bienvenido a Firefly Garden!",
  welcomeSubtitle: "Cuéntanos tu nombre y tu edad para abrir tu primera aventura ilustrada.",
  welcomeNameLabel: "Tu nombre",
  welcomeNamePlaceholder: "Ej.: Sofía, Mateo, Luna…",
  welcomeAgeLabel: "¿Cuántos años tienes?",
  welcomeAgeUnit: "años",
  welcomeContinueScan: "Tomar o subir foto de un animal",
  welcomeSkipGarden: "Ir directo al jardín",
  scanStepEyebrow: "LUPA MÁGICA · PASO 2",
  scanTitle: "Muéstranos el amigo animal del cuento",
  scanSubtitle: "Usa la cámara, sube una foto o toca un ejemplo abajo.",
  scanCameraBtn: "Abrir cámara",
  scanCaptureBtn: "Tomar foto",
  scanCancelCameraBtn: "Cerrar cámara",
  scanUploadBtn: "Subir foto",
  scanQuickTitle: "O toca una foto de ejemplo:",
  scanUnknownSampleTag: "Probar desconocido",
  scanScanning: "Las luciérnagas observan tu foto con cariño…",
  scanResultSpecies: "Especie detectada",
  scanResultColor: "Color principal",
  scanResultConfidence: "Confianza",
  scanMatchCta: (name) => `Abrir el cuento de ${name}`,
  scanOpenGardenFriendBtn: (name) => `Ver a ${name} en el jardín`,
  scanUnknownTitle: "¡Oh! Un visitante desconocido",
  scanUnknownBody: "El jardín guarda cuentos de Mimi (coneja), Nori (gato), Bobo (perro), Lulu (pata) y Tilo (tortuga). ¡Prueba con uno de ellos o visita el jardín!",
  scanRetryBtn: "Probar otra foto",
  scanGoGardenBtn: "Ir a Firefly Garden",
  scanLiveTag: "Visión IA en vivo",
  scanFixtureTag: "Muestra del jardín",
  scanNoCameraError: "No se pudo abrir la cámara. Sube una foto o elige un ejemplo abajo.",
  scanEditProfileBtn: "Cambiar nombre y edad",
  speciesLabels: {
    rabbit: "Conejo",
    cat: "Gato",
    dog: "Perro",
    duck: "Pato",
    turtle: "Tortuga",
    unknown: "Visitante desconocido",
  },
  colorLabels: {
    white: "Blanco puro",
    black: "Negro noche",
    brown: "Marrón cálido",
    orange: "Naranja vivo",
    yellow: "Amarillo sol",
  },
};

const BUNDLES: Record<string, TranslationBundle> = {
  vi: VI,
  en: EN,
  "fr-FR": FR,
  "es-ES": ES,
};

export function getUi(locale: string): TranslationBundle {
  return BUNDLES[locale] || VI;
}

export const FRIEND_META: Record<
  string,
  Record<
    LocaleCode,
    { name: string; species: string; value: string; slogan: string; skill: string }
  >
> = {
  mimi: {
    vi: {
      name: "Mimi",
      species: "Thỏ",
      value: "Dũng cảm",
      slogan: "Mình thử nhé!",
      skill: "Nhảy cao tới chỗ khó với",
    },
    en: {
      name: "Mimi",
      species: "Rabbit",
      value: "Courage",
      slogan: "Let’s give it a try!",
      skill: "Jumping softly to reach high places",
    },
    "fr-FR": {
      name: "Mimi",
      species: "Lapine",
      value: "Courage",
      slogan: "On essaie !",
      skill: "Sauter doucement en hauteur",
    },
    "es-ES": {
      name: "Mimi",
      species: "Conejita",
      value: "Valentía",
      slogan: "¡Vamos a intentarlo!",
      skill: "Saltar suave a lugares altos",
    },
  },
  nori: {
    vi: {
      name: "Nori",
      species: "Mèo",
      value: "Tò mò",
      slogan: "Nhìn kỹ, thấy hay!",
      skill: "Quan sát tỉ mỉ tìm dấu vết nhỏ",
    },
    en: {
      name: "Nori",
      species: "Cat",
      value: "Curiosity",
      slogan: "Look closely, find wonders!",
      skill: "Observing carefully to spot hidden clues",
    },
    "fr-FR": {
      name: "Nori",
      species: "Chatte",
      value: "Curiosité",
      slogan: "Regarde, quelle merveille !",
      skill: "Observer avec attention pour trouver des indices",
    },
    "es-ES": {
      name: "Nori",
      species: "Gatita",
      value: "Curiosidad",
      slogan: "¡Mira bien y descubre!",
      skill: "Observar con cuidado para hallar pistas",
    },
  },
  bobo: {
    vi: {
      name: "Bobo",
      species: "Chó",
      value: "Tử tế",
      slogan: "Có mình giúp đây!",
      skill: "Lắng nghe tinh tường và giúp bạn",
    },
    en: {
      name: "Bobo",
      species: "Dog",
      value: "Kindness",
      slogan: "I am here to help!",
      skill: "Listening carefully to locate sounds and help friends",
    },
    "fr-FR": {
      name: "Bobo",
      species: "Chien",
      value: "Gentillesse",
      slogan: "Je suis là pour aider !",
      skill: "Écouter attentivement pour aider ses amis",
    },
    "es-ES": {
      name: "Bobo",
      species: "Perrito",
      value: "Amabilidad",
      slogan: "¡Aquí estoy para ayudar!",
      skill: "Escuchar atento para encontrar sonidos y ayudar",
    },
  },
  lulu: {
    vi: {
      name: "Lulu",
      species: "Vịt",
      value: "Sáng tạo",
      slogan: "Thử cách mới nào!",
      skill: "Ghép lá rụng thành dụng cụ khéo léo",
    },
    en: {
      name: "Lulu",
      species: "Duck",
      value: "Creativity",
      slogan: "Let’s try a new way!",
      skill: "Joining fallen leaves to make a helpful tool",
    },
    "fr-FR": {
      name: "Lulu",
      species: "Cane",
      value: "Créativité",
      slogan: "Essayons autrement !",
      skill: "Assembler des feuilles pour créer un outil",
    },
    "es-ES": {
      name: "Lulu",
      species: "Patita",
      value: "Creatividad",
      slogan: "¡Probemos otra idea!",
      skill: "Unir hojas caídas para crear herramientas",
    },
  },
  tilo: {
    vi: {
      name: "Tilo",
      species: "Rùa",
      value: "Kiên trì",
      slogan: "Từng bước, mình tới!",
      skill: "Nhớ lối đi khô ráo từng bước một",
    },
    en: {
      name: "Tilo",
      species: "Turtle",
      value: "Perseverance",
      slogan: "One step at a time!",
      skill: "Remembering safe dry paths step by step",
    },
    "fr-FR": {
      name: "Tilo",
      species: "Tortue",
      value: "Persévérance",
      slogan: "Un pas à la fois !",
      skill: "Retenir un chemin sûr pas à pas",
    },
    "es-ES": {
      name: "Tilo",
      species: "Tortuga",
      value: "Perseverancia",
      slogan: "¡Un paso cada vez!",
      skill: "Recordar un camino seguro paso a paso",
    },
  },
};

/** Opening line of every garden greeting; the child's name comes from the welcome form. */
export const GREETING_HELLO: Record<LocaleCode, (name?: string) => string> = {
  vi: (name) => (name ? `Chào ${name}!` : "Chào bé!"),
  en: (name) => (name ? `Hi ${name}!` : "Hi there!"),
  "fr-FR": (name) => (name ? `Coucou ${name}\u00a0!` : "Coucou\u00a0!"),
  "es-ES": (name) => (name ? `¡Hola, ${name}!` : "¡Hola!"),
};

/**
 * What each friend says after the hello: who they are, how they help, then their story slogan.
 * Animal calls are real sounds (frontend/public/narration/calls), so they are not written here.
 * scripts/prepare_greetings.py records these lines in the storyteller voice.
 */
export const FRIEND_GREETINGS: Record<
  string,
  Record<LocaleCode, { greeting: string; pitch: number; rate: number }>
> = {
  mimi: {
    vi: {
      greeting: "Mình là Thỏ Mimi. Gặp chỗ cao hay việc khó, mình hít một hơi thật sâu rồi nhảy thử. Mình thử nhé!",
      pitch: 1.18,
      rate: 0.96,
    },
    en: {
      greeting: "I'm Rabbit Mimi. When something feels too high or too hard, I take a deep breath and jump. Let’s give it a try!",
      pitch: 1.18,
      rate: 0.96,
    },
    "fr-FR": {
      greeting: "C’est moi, Lapine Mimi. Quand quelque chose semble trop haut ou trop difficile, je respire bien fort et je saute. On essaie !",
      pitch: 1.18,
      rate: 0.96,
    },
    "es-ES": {
      greeting: "Soy Conejita Mimi. Cuando algo parece muy alto o muy difícil, respiro hondo y salto. ¡Vamos a intentarlo!",
      pitch: 1.18,
      rate: 0.96,
    },
  },
  nori: {
    vi: {
      greeting: "Mình là Mèo Nori. Khu vườn giấu nhiều điều thú vị lắm, chỉ cần mình nhìn thật chậm và thật kỹ. Nhìn kỹ, thấy hay!",
      pitch: 1.12,
      rate: 0.95,
    },
    en: {
      greeting: "I'm Cat Nori. The garden hides lots of little wonders, and we only need to look slowly and carefully. Look closely, find wonders!",
      pitch: 1.12,
      rate: 0.95,
    },
    "fr-FR": {
      greeting: "C’est moi, Chatte Nori. Le jardin cache plein de petites merveilles : il suffit de regarder lentement. Regarde, quelle merveille !",
      pitch: 1.12,
      rate: 0.95,
    },
    "es-ES": {
      greeting: "Soy Gatita Nori. El jardín esconde muchas maravillas pequeñas: solo hay que mirar despacio. ¡Mira bien y descubre!",
      pitch: 1.12,
      rate: 0.95,
    },
  },
  bobo: {
    vi: {
      greeting: "Mình là Chó Bobo. Bạn nào cần giúp, mình sẽ lắng nghe thật kỹ và ở ngay bên cạnh. Có mình giúp đây!",
      pitch: 0.94,
      rate: 0.92,
    },
    en: {
      greeting: "I'm Dog Bobo. When a friend needs help, I listen carefully and stay close by. I am here to help!",
      pitch: 0.94,
      rate: 0.92,
    },
    "fr-FR": {
      greeting: "C’est moi, Chien Bobo. Quand un ami a besoin d’aide, j’écoute bien et je reste tout près. Je suis là pour aider !",
      pitch: 0.94,
      rate: 0.92,
    },
    "es-ES": {
      greeting: "Soy Perrito Bobo. Cuando un amigo necesita ayuda, escucho con atención y me quedo cerca. ¡Aquí estoy para ayudar!",
      pitch: 0.94,
      rate: 0.92,
    },
  },
  lulu: {
    vi: {
      greeting: "Mình là Vịt Lulu. Một chiếc lá rơi cũng có thể thành chiếc thuyền xinh, nếu mình chịu nghĩ cách mới. Thử cách mới nào!",
      pitch: 1.2,
      rate: 0.97,
    },
    en: {
      greeting: "I'm Duck Lulu. A fallen leaf can become a little boat if we think of a new way. Let’s try a new way!",
      pitch: 1.2,
      rate: 0.97,
    },
    "fr-FR": {
      greeting: "C’est moi, Cane Lulu. Une feuille tombée peut devenir un petit bateau si on cherche une nouvelle idée. Essayons autrement !",
      pitch: 1.2,
      rate: 0.97,
    },
    "es-ES": {
      greeting: "Soy Patita Lulu. Una hoja caída puede ser un barquito si pensamos una idea nueva. ¡Probemos otra idea!",
      pitch: 1.2,
      rate: 0.97,
    },
  },
  tilo: {
    vi: {
      greeting: "Mình là Rùa Tilo. Mình đi chậm thôi, nhưng không bao giờ bỏ cuộc, nên lần nào cũng tới nơi. Từng bước, mình tới!",
      pitch: 0.86,
      rate: 0.86,
    },
    en: {
      greeting: "I'm Turtle Tilo. I walk slowly, but I never give up, so I always get there. One step at a time!",
      pitch: 0.86,
      rate: 0.86,
    },
    "fr-FR": {
      greeting: "C’est moi, Tortue Tilo. Je marche doucement, mais je n’abandonne jamais, alors j’arrive toujours. Un pas à la fois !",
      pitch: 0.86,
      rate: 0.86,
    },
    "es-ES": {
      greeting: "Soy Tortuga Tilo. Camino despacio, pero nunca me rindo, y siempre llego. ¡Un paso cada vez!",
      pitch: 0.86,
      rate: 0.86,
    },
  },
};

