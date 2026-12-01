// 한국어 / 영어(KO / EN) 전환 모듈 (메모리 전용, 페이지를 새로고침하면 한국어로 초기화)
(function () {
  let lang = 'ko';

  const EXACT = {
    // 상단 바 · 내비게이션
    '🍚 밥약': '🍚 Yummy',
    '선배 찾기': 'Find Seniors',
    '밥친구 찾기': 'Meal Buddies',
    '☕ 이벤트': '☕ Event',
    '내 밥약': 'My Meals',
    '알림': 'Alerts',
    '내 프로필': 'Profile',
    '로그인': 'Log In',
    '로그아웃': 'Log Out',
    '회원가입': 'Sign Up',

    // 홈 · 밥친구 히어로 & 필터
    '선배, 밥 한 끼 해요!': 'Grab a Meal with a Senior!',
    '전공, 진로, 학교생활이 궁금하다면 부담 없이 선배에게 밥약을 신청해 보세요.':
      'Curious about majors, careers, or campus life? Send a casual meal request to a senior!',
    '동기·후배와 편하게 밥 한 끼!': 'Eat Together with Peers & Juniors!',
    '내 학번 기준 동기·후배 밥친구를 찾고, 오늘의 학식 메뉴와 더치페이 계산기까지 한 번에 써 보세요.':
      'Find peers & juniors by admission year, check campus cafeteria menus, and split the bill in one place.',
    '로그인하고 시작하기': 'Log In to Get Started',
    '전체 학과': 'All Departments',
    '전체 요일': 'All Days',
    '전체 시간대': 'All Time Slots',
    '이름, 학과, 소개로 검색': 'Search by name, dept, or bio',
    '로그인하면 우리 학과·단과대 선배를 먼저 모아서 보여드려요.':
      'Log in to see seniors from your department and college highlighted first.',
    '로그인하면 내 학번 기준 동기·후배 밥친구를 먼저 모아서 보여드려요.':
      'Log in to see peers and juniors matching your admission year first.',
    '같은 학과 선배라 전공 이야기를 바로 나눌 수 있어요.':
      'Same-department seniors — great for chatting about courses and your major.',
    '같은 학과 동기·후배와 편하게 밥 한 끼 나눠 보세요.':
      'Grab a casual meal with peers and juniors from your department.',
    '같은 학과': 'Same Dept',
    '같은 단과대': 'Same College',
    '🍚 전체 선배': '🍚 All Seniors',
    '🍚 다른 학과 선배': '🍚 Other Dept Seniors',
    '🍚 전체 밥친구': '🍚 All Meal Buddies',
    '🍚 다른 학과 밥친구': '🍚 Other Dept Buddies',
    '☕ 수요일 공강 밥약 가능': '☕ Wed Free-Period Event Eligible',
    '조건에 맞는 선배가 없어요. 필터를 바꿔 보세요.': 'No matching seniors found. Try adjusting the filters.',
    '조건에 맞는 밥친구가 없어요. 필터를 바꿔 보세요.': 'No matching meal buddies found. Try adjusting the filters.',

    // 학식 메뉴 · 더치페이
    '🍱 오늘의 학식 메뉴': "🍱 Today's Cafeteria Menu",
    '학생복지관(A 4,500원 / B 6,500원) · 기숙사 · 창의보육원 메뉴를 요일별로 골라 보세요.':
      'Browse weekday menus for Student Welfare Hall (Menu A ₩4,500 / Menu B ₩6,500), Dormitory, and Creative Incubation Center.',
    '🏫 학생복지관': '🏫 Student Welfare Hall',
    '🏫 기숙사 (창의인재원)': '🏫 Dormitory (Creative Talent Hall)',
    '🏫 창의보육원': '🏫 Creative Incubation Center',
    '점심 11:00~14:00 · 저녁 17:00~18:30': 'Lunch 11:00~14:00 · Dinner 17:00~18:30',
    '조식 07:30~09:00 · 중식 11:30~13:30 · 석식 17:00~18:50': 'Breakfast 07:30~09:00 · Lunch 11:30~13:30 · Dinner 17:00~18:50',
    '점심 11:30~13:30': 'Lunch 11:30~13:30',
    'A메뉴': 'Menu A',
    'B메뉴': 'Menu B',
    '오늘의 식단': 'Daily Set',
    '4,500원': '₩4,500',
    '6,500원': '₩6,500',
    '5,500원': '₩5,500',
    '6,000원': '₩6,000',
    '🧾 더치페이 (엔빵) 계산기': '🧾 Dutch Pay (Split Bill) Calculator',
    '🧾 엔빵 계산기': '🧾 Split Bill Calculator',
    '밥친구와 같이 먹고 바로 정산해 보세요. 위 학식 버튼을 눌러 금액을 더할 수도 있어요.':
      'Split meal costs right away with your buddies. Tap cafeteria presets below to add prices quickly.',
    '+ 복지관 A (4,500원)': '+ Welfare A (₩4,500)',
    '+ 복지관 B (6,500원)': '+ Welfare B (₩6,500)',
    '+ 기숙사 (5,500원)': '+ Dorm (₩5,500)',
    '+ 창의보육원 (6,000원)': '+ Incubation (₩6,000)',
    '초기화': 'Reset',
    '총 금액 (원)': 'Total Amount (KRW)',
    '인원 (명)': 'People',
    '송금처 메모': 'Payment Memo',
    '(선택)': '(Optional)',
    '예: 11000': 'e.g. 11000',
    '예: 카카오페이 / 토스로 보내주세요': 'e.g. KakaoPay / Toss / Bank account',
    '총 금액과 인원을 입력하면 10원 단위로 올려 1인당 금액을 계산해 드려요.':
      'Enter total amount & people to calculate per-person cost (rounded up to ₩10).',
    '총 금액과 2명 이상 인원을 입력해 주세요.': 'Please enter a total amount and at least 2 people.',
    '엔빵 결과 복사': 'Copy Split Result',
    '대화방에 보내기': 'Send to Chat',
    '엔빵 결과를 복사했어요!': 'Split result copied!',
    '엔빵 결과를 대화방에 보냈어요.': 'Sent split result to chat.',

    // 학식 음식명
    '제육덮밥': 'Spicy Pork Rice Bowl',
    '유부장국': 'Fried Tofu Miso Soup',
    '배추김치': 'Napa Cabbage Kimchi',
    '수제등심돈까스': 'Handmade Pork Cutlet',
    '크림스프': 'Cream Soup',
    '양배추샐러드': 'Cabbage Salad',
    '단무지': 'Pickled Radish',
    '김치볶음밥&계란후라이': 'Kimchi Fried Rice & Fried Egg',
    '어묵국': 'Fish Cake Soup',
    '깍두기': 'Cubed Radish Kimchi',
    '치즈닭갈비정식': 'Cheese Dakgalbi Set',
    '미역국': 'Seaweed Soup',
    '마카로니샐러드': 'Macaroni Salad',
    '공깃밥': 'Steamed Rice',
    '카레라이스&소시지': 'Curry Rice & Sausage',
    '미소국': 'Miso Soup',
    '직화불고기뚝배기': 'Chargrilled Bulgogi Hot Pot',
    '잡채': 'Japchae (Glass Noodles)',
    '계란말이': 'Rolled Omelette',
    '참치마요덮밥': 'Tuna Mayo Rice Bowl',
    '콩나물국': 'Bean Sprout Soup',
    '매콤크림파스타&마늘빵': 'Spicy Cream Pasta & Garlic Bread',
    '치킨텐더': 'Chicken Tenders',
    '피클': 'Pickles',
    '얼큰순두부찌개': 'Spicy Soft Tofu Stew',
    '어묵볶음': 'Stir-fried Fish Cake',
    '규동&미니우동 세트': 'Gyudon & Mini Udon Set',
    '타코야끼': 'Takoyaki',
    '초생강': 'Pickled Ginger',
    '뼈해장국': 'Pork Bone Hangover Soup',
    '오징어젓갈': 'Seasoned Salted Squid',
    '깻잎장아찌': 'Pickled Perilla Leaves',
    '석박지': 'Radish Kimchi',
    '간장찜닭': 'Soy Sauce Braised Chicken',
    '시금치된장국': 'Spinach Soybean Soup',
    '감자채볶음': 'Stir-fried Shredded Potato',
    '뚝배기불고기': 'Earthenware Pot Bulgogi',
    '계란찜': 'Steamed Egg',
    '콩자반': 'Braised Black Beans',
    '부대찌개&라면사리': 'Army Stew & Ramen',
    '함박스테이크': 'Hamburg Steak',
    '무생채': 'Spicy Radish Salad',
    '삼겹살김치찜': 'Braised Pork Belly & Kimchi',
    '미역냉국': 'Chilled Seaweed Soup',
    '두부조림': 'Braised Tofu',
    '열무김치': 'Young Radish Kimchi',
    '고등어무조림': 'Braised Mackerel & Radish',
    '청국장찌개': 'Fermented Soybean Stew',
    '시금치나물': 'Seasoned Spinach',
    '소고기버섯전골': 'Beef & Mushroom Hot Pot',
    '애호박볶음': 'Stir-fried Zucchini',
    '오징어볶음&소면': 'Spicy Stir-fried Squid & Noodles',
    '백김치': 'White Kimchi',
    '닭볶음탕': 'Spicy Braised Chicken Stew',
    '북어해장국': 'Dried Pollack Soup',
    '도토리묵무침': 'Seasoned Acorn Jelly',
    '돈사태김치찌개': 'Pork Kimchi Stew',
    '동그랑땡전': 'Korean Meat Patties',
    '숙주나물': 'Seasoned Mung Bean Sprouts',
    '총각김치': 'Ponytail Radish Kimchi',

    // 이벤트
    '수요일 공강 밥약 이벤트': 'Wednesday Free-Period Coffee Event',
    '매주 수요일 13:00~15:00 전체 공강 시간에 밥약을 잡으면 커피 기프티콘 추첨에 자동 응모!':
      'Book a meal every Wed 13:00–15:00 (campus free period) for automatic entry into a coffee gift card raffle!',
    '자세히 →': 'Details →',
    '공강 시간 가능한 선배 찾기': 'Find Wed Free-Period Seniors',
    '참여 방법': 'How to Join',
    '내 응모 내역': 'My Raffle Entries',
    '로그인하면 내 응모 내역을 볼 수 있어요.': 'Log in to view your raffle entries.',
    '아직 응모한 밥약이 없어요. 수요일 13:00~15:00로 밥약을 잡아 보세요!':
      'No entries yet. Schedule a meal on Wednesday 13:00–15:00 to enter!',
    '커피 기프티콘 이벤트': 'Coffee Gift Card Event',

    // 선배 상세 · 신청
    '← 선배 목록': '← Back to List',
    '가능한 요일': 'Available Days',
    '가능한 시간대': 'Available Times',
    '신고하기': 'Report',
    '차단하기': 'Block',
    '로그인하고 신청하기': 'Log In to Request',
    '수정하기': 'Edit',
    '내 밥약에서 보기': 'View in My Meals',
    '밥약 신청하기': 'Send a Meal Request',
    '선택 안 함': 'None',
    '일': 'Day',
    '신청 보내기': 'Send Request',
    '어떤 이야기를 나누고 싶은지 적어 주세요.': 'Write what you would like to chat about.',
    '찾을 수 없는 프로필이에요.': 'Profile not found.',
    '목록으로': 'Back to List',
    '선배가 가능한 요일이 아직 등록되지 않았어요.': 'No available days registered yet.',
    '이 선배는 지금 신청이 많이 밀려 있어요. 나중에 다시 신청해 주세요.':
      'This senior currently has too many pending requests. Please try again later.',

    // 내 밥약 · 상태 · 대화
    '받은 신청': 'Received',
    '보낸 신청': 'Sent',
    '대기 중': 'Pending',
    '수락됨': 'Accepted',
    '거절됨': 'Declined',
    '만료됨': 'Expired',
    '취소됨': 'Cancelled',
    '확정할 일시': 'Select Confirmed Time',
    '수락': 'Accept',
    '거절': 'Decline',
    '신청 취소': 'Cancel Request',
    '💬 대화하기': '💬 Open Chat',
    '💬 지난 대화 보기': '💬 View Past Chat',
    '← 내 밥약': '← My Meals',
    '보내기': 'Send',
    '메시지를 입력하세요 (Enter로 전송)': 'Type a message (Enter to send)',
    '첫 만남은 학생식당 등 교내의 사람이 많은 곳에서 하는 걸 권해요.':
      'We recommend meeting in a busy campus spot like the cafeteria for your first meal.',
    '연락처는 밥약이 수락되면 공개돼요. 그 전에는 여기서 편하게 이야기하세요.':
      'Contact info is shared once accepted. Feel free to chat here until then!',
    '아직 대화가 없어요. 먼저 인사를 건네 보세요!': 'No messages yet. Say hello first!',
    '아직 보낸 신청이 없어요.': 'No sent requests yet.',
    '선배를 찾아보세요.': 'Browse seniors.',
    '아직 받은 신청이 없어요.': 'No received requests yet.',
    '선배 프로필을 공개': 'Publish your senior profile',
    '볼 수 없는 대화예요.': 'You do not have access to this chat.',
    '내 밥약으로': 'Go to My Meals',

    // 프로필 · 알림 · 로그인 · 가입
    '기본 정보': 'Basic Info',
    '이름': 'Name',
    '학과': 'Department',
    '학번': 'Year',
    '학번 (입학년도 두 자리)': 'Admission Year (2 digits)',
    '연락처': 'Contact',
    '(밥약이 수락된 상대에게만 보여요)': '(Visible only after a request is accepted)',
    '(수락된 상대에게만 공개)': '(Visible only after acceptance)',
    '기본 정보 저장': 'Save Basic Info',
    '선배 프로필': 'Senior / Buddy Profile',
    '공개하면 후배들이 목록에서 보고 밥약을 신청할 수 있어요.':
      'When public, others can find you in the directory and send meal requests.',
    '선배 프로필 공개하기': 'Make profile public',
    '선배 프로필 저장': 'Save Profile',
    '데모 데이터 초기화': 'Reset Demo Data',
    '학과를 선택하세요': 'Select your department',
    '전공, 동아리, 나눌 수 있는 이야기를 적어 주세요.': 'Share your major, clubs, or topics you enjoy talking about.',
    '예: 카카오톡 오픈채팅 링크 또는 인스타그램 @아이디': 'e.g. KakaoTalk OpenChat link or Instagram @handle',
    '새 알림이 없어요.': 'No notifications yet.',
    '아이디': 'Username',
    '비밀번호': 'Password',
    '(영문, 숫자, _ 3~20자)': '(3–20 letters, numbers, or _)',
    '(4자 이상)': '(4+ characters)',
    '처음이신가요?': 'New here?',
    '가입하기': 'Create Account',
    '데이터는 이 브라우저에만 저장돼요. 실제 비밀번호는 쓰지 마세요.':
      'Demo mode — do not use a real password.',
    '데모 계정으로 둘러보기': 'Try with a Demo Account',
    '한 브라우저에서 계정을 바꿔 가며 신청 → 수락 흐름을 확인할 수 있어요.':
      'Switch between accounts to try the full Request → Accept → Contact Reveal flow.',
    '후배로 체험 (박정환, 지능형시스템공학과 26학번)': "Try as Junior (Park Jeonghwan, Intelligent Systems '26)",
    '선배로 체험 (이효민, 지능형시스템공학과 20학번)': "Try as Senior (Lee Hyomin, Intelligent Systems '20)",
    '없는 페이지예요.': 'Page not found.',
    '홈으로': 'Go Home',
    '로그아웃했어요.': 'Logged out.',
    '밥약 신청을 보냈어요!': 'Meal request sent!',
    '밥약을 수락했어요! 연락처가 공개됐어요.': 'Request accepted! Contact info is now visible.',
    '신청을 거절했어요.': 'Request declined.',
    '신청을 취소했어요.': 'Request cancelled.',
    '기본 정보를 저장했어요.': 'Basic info saved.',
    '선배 프로필을 저장했어요.': 'Profile saved.',
    '데모 데이터를 초기화했어요.': 'Demo data reset.',
    '신고가 접수됐어요.': 'Report submitted.',
    '차단했어요.': 'User blocked.',
    '가입을 환영해요!': 'Welcome aboard!',

    // 밥약 후기 · 매너 평가
    '⭐ 매너 평가': '⭐ Manner Rating & Reviews',
    '⭐ 후기 남기기': '⭐ Write Review',
    '후기 남기기': 'Submit Review',
    '내가 남긴 후기': 'Your review',
    '아직 받은 후기가 없어요. 밥약 후 첫 후기를 남겨 주세요!': 'No reviews yet. Leave the first review after your meal!',
    '아직 받은 후기가 없어요. 밥약이 끝나면 상대가 후기를 남길 수 있어요.': 'No reviews yet. Others can leave a review after your meal.',
    '별점': 'Rating',
    '좋았던 점': 'What was great?',
    '(여러 개 골라도 돼요)': '(Select all that apply)',
    '한 줄 후기': 'Short Review',
    '다른 학생들에게 도움이 되는 후기를 남겨 주세요.': 'Share a helpful review for other students.',
    '후기를 남겼어요. 고마워요! ⭐': 'Review submitted. Thank you! ⭐',
    '후기를 남길 수 없는 밥약이에요.': 'Cannot review this meal.',
    '수락된 밥약에만 후기를 남길 수 있어요.': 'Only accepted meals can be reviewed.',
    '밥약 날짜가 지나면 후기를 남길 수 있어요.': 'You can leave a review once the meal date arrives.',
    '이미 후기를 남겼어요.': 'You already reviewed this meal.',
    '후기를 남길 수 없는 사용자예요.': 'Cannot review this user.',
    '⏰ 약속 시간을 잘 지켜요': '⏰ Always on time',
    '😊 친절하고 편했어요': '😊 Kind & comfortable',
    '💬 대화가 즐거웠어요': '💬 Great conversation',
    '📚 도움 되는 이야기를 들었어요': '📚 Helpful advice',
    '🍽️ 메뉴·장소를 잘 골랐어요': '🍽️ Great food & spot pick',
    '🙌 또 만나고 싶어요': '🙌 Would meet again',
    '약속에 안 나왔거나 불쾌한 일이 있었다면 후기 대신 프로필의': 'If there was a no-show or issue, please use',
    '를 이용해 주세요.': ' on their profile instead of a review.',
    '알 수 없음': 'Unknown',
  };

  const COLLEGES_EN = {
    '공학대학': 'College of Engineering',
    '소프트웨어융합대학': 'College of Computing',
    '약학대학': 'College of Pharmacy',
    '첨단융합대학': 'College of Advanced Convergence',
    '글로벌문화통상대학': 'College of Global Culture & Commerce',
    '커뮤니케이션&컬처대학': 'College of Communication & Culture',
    '경상대학': 'College of Business & Economics',
    '디자인대학': 'College of Design',
    '예체능대학': 'College of Sports & Arts',
    'LIONS칼리지': 'LIONS College',
  };

  const DEPTS_EN = {
    '건축학부': 'Architecture',
    '건설환경공학과': 'Civil & Environmental Eng.',
    '교통·물류공학과': 'Transportation & Logistics Eng.',
    '전자공학부': 'Electronic Eng.',
    '배터리소재화학공학과': 'Battery Materials & Chemical Eng.',
    '기계공학과': 'Mechanical Eng.',
    '산업경영공학과': 'Industrial & Management Eng.',
    '로봇공학과': 'Robotics Eng.',
    '에너지바이오학과': 'Energy & Bio Eng.',
    '해양융합공학과': 'Marine Science & Convergence Eng.',
    '융합시스템공학과': 'Convergence Systems Eng.',
    '스마트융합공학부': 'Smart Convergence Eng.',
    '지능형시스템공학과': 'Intelligent Systems Eng.',
    '컴퓨터학부': 'Computer Science',
    'ICT융합학부': 'ICT Convergence',
    '인공지능학과': 'Artificial Intelligence',
    '수리데이터사이언스학과': 'Mathematical Data Science',
    '약학과': 'Pharmacy',
    '차세대반도체융합공학부': 'Next-Gen Semiconductor Eng.',
    '바이오신약융합학부': 'Bio & New Drug Convergence',
    '지능정보양자공학전공': 'Intelligent Info & Quantum Eng.',
    '국방전략기술공학과': 'Defense Strategic Tech Eng.',
    '글로벌문화통상학부': 'Global Culture & Commerce',
    '광고홍보학과': 'Advertising & PR',
    '미디어학과': 'Media & Communication',
    '문화인류학과': 'Cultural Anthropology',
    '문화콘텐츠학과': 'Cultural Contents',
    '경제학부': 'Economics',
    '경영학부': 'Business Admin.',
    '보험계리학과': 'Actuarial Science',
    '회계세무학과': 'Accounting & Tax',
    '주얼리·패션디자인학과': 'Jewelry & Fashion Design',
    '영상디자인학과': 'Film & Video Design',
    '융합디자인학부': 'Convergence Design',
    '스포츠과학부': 'Sports Science',
    '무용예술학과': 'Dance Arts',
    '실용음악학과': 'Applied Music',
    'LIONS자율전공학부': 'LIONS Liberal Studies',
  };

  const DAY_EN = { 일: 'Sun', 월: 'Mon', 화: 'Tue', 수: 'Wed', 목: 'Thu', 금: 'Fri', 토: 'Sat' };
  const MONTH_EN = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function translateText(raw) {
    if (!raw || typeof raw !== 'string') return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const lead = raw.slice(0, raw.indexOf(trimmed));
    const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);

    if (EXACT[trimmed]) return lead + EXACT[trimmed] + trail;
    if (DEPTS_EN[trimmed]) return lead + DEPTS_EN[trimmed] + trail;
    if (COLLEGES_EN[trimmed]) return lead + COLLEGES_EN[trimmed] + trail;
    if (DAY_EN[trimmed]) return lead + DAY_EN[trimmed] + trail;

    let s = trimmed;

    // 요일 (월요일 -> Mon)
    if (/^[일월화수목금토]요일$/.test(s)) return lead + DAY_EN[s[0]] + trail;

    // 인원 수 (22명 -> 22)
    if (/^\d+명$/.test(s)) return lead + s.replace('명', '') + trail;

    // 월 표기 (12월 -> Dec)
    const mMonth = s.match(/^(\d{1,2})월$/);
    if (mMonth && MONTH_EN[Number(mMonth[1])]) return lead + MONTH_EN[Number(mMonth[1])] + trail;

    // 일 표기 (15일 (화) ☕ -> Dec/15 (Tue))
    s = s.replace(/(\d{1,2})월\s*(\d{1,2})일\s*\(([일월화수목금토])\)/g, (_, m, d, wd) => `${MONTH_EN[Number(m)] || m} ${d} (${DAY_EN[wd]})`);
    s = s.replace(/^(\d{1,2})일\s*\(([일월화수목금토])\)(.*)$/, (_, d, wd, rest) => `${d} (${DAY_EN[wd]})${rest}`);

    // 오늘의 학식 요일 표기
    s = s.replace(/^([월화수목금])요일 기준 · 예시 식단$/, (_, d) => `${DAY_EN[d]} · Sample Menu`);

    // 섹션 제목
    s = s.replace(/^🍽️ 우리 학과 선배 · (.+)$/, (_, d) => `🍽️ My Dept Seniors · ${DEPTS_EN[d] || d}`);
    s = s.replace(/^🍽️ 우리 학과 밥친구 · (.+)$/, (_, d) => `🍽️ My Dept Meal Buddies · ${DEPTS_EN[d] || d}`);
    s = s.replace(/^🥢 같은 단과대 선배 · (.+)$/, (_, c) => `🥢 Same College Seniors · ${COLLEGES_EN[c] || c}`);
    s = s.replace(/^🥢 같은 단과대 밥친구 · (.+)$/, (_, c) => `🥢 Same College Buddies · ${COLLEGES_EN[c] || c}`);

    // 학과 · 학번 · 동기/후배 라인
    s = s.replace(/^(.+?)\s*·\s*(\d{2})학번(\s*·\s*(동기|후배))?$/, (_, d, yr, _r, rel) => {
      const dept = DEPTS_EN[d] || d;
      const relEn = rel === '동기' ? ' · Peer' : rel === '후배' ? ' · Junior' : '';
      return `${dept} · '${yr}${relEn}`;
    });

    // 희망 일시 / 글자수 / 시간대 이벤트 문구
    s = s.replace(/^희망 일시 (\d+) \(필수\)$/, 'Preferred Time $1 (Required)');
    s = s.replace(/^희망 일시 (\d+) \(선택\)$/, 'Preferred Time $1 (Optional)');
    s = s.replace(/☕ 수요일이면 이벤트/g, '☕ Wed Coffee Event');
    s = s.replace(/^한마디 \((\d+)자 이내\)$/, 'Message (up to $1 chars)');
    s = s.replace(/^자기소개 \((\d+)자 이내\)$/, 'Bio (up to $1 chars)');

    // 엔빵 계산기 결과
    s = s.replace(
      /^🧾 엔빵: 총 ([\d,]+)원 ÷ (\d+)명 = 1인 ([\d,]+)원(?:\s*\(올림 때문에 ([\d,]+)원 남아요\))?(?:\s*·\s*송금처:\s*(.+))?$/,
      (_, total, ppl, each, extra, memo) =>
        `🧾 Split: Total ₩${total} ÷ ${ppl} = ₩${each} each${extra ? ` (₩${extra} extra from rounding)` : ''}${memo ? ` · Pay to: ${memo}` : ''}`
    );

    // 신청 상태 · 시간 경과 · 알림 · 로그인 토스트
    s = s.replace(/^(보낸|받은) 신청 · (.+)$/, (_, kind, ago) => `${kind === '보낸' ? 'Sent' : 'Received'} · ${translateText(ago)}`);
    s = s.replace(/^방금 전$/, 'Just now');
    s = s.replace(/^(\d+)분 전$/, '$1m ago');
    s = s.replace(/^(\d+)시간 전$/, '$1h ago');
    s = s.replace(/^(\d+)일 전$/, '$1d ago');
    s = s.replace(/^(오전|오후) (\d{1,2}:\d{2})$/, (_, ap, hm) => `${hm} ${ap === '오전' ? 'AM' : 'PM'}`);
    s = s.replace(/^(\d{1,2}\/\d{1,2}) (오전|오후) (\d{1,2}:\d{2})$/, (_, md, ap, hm) => `${md} ${hm} ${ap === '오전' ? 'AM' : 'PM'}`);
    s = s.replace(/ · 확정$/, ' · Confirmed');
    s = s.replace(/^(.+)님 연락처$/, "$1's Contact");
    s = s.replace(/^(.+)님으로 로그인했어요\.$/, 'Signed in as $1.');
    s = s.replace(/^(.+)님이 밥약을 신청했어요\.$/, '$1 sent you a meal request.');
    s = s.replace(/^(.+)님이 밥약을 수락했어요\. 연락처를 확인해 보세요\.$/, '$1 accepted your request! Check their contact info.');
    s = s.replace(/^(.+)님이 밥약을 거절했어요\.$/, '$1 declined your meal request.');
    s = s.replace(/^(.+)님에게 새 메시지가 왔어요\.$/, 'New message from $1.');
    s = s.replace(/^(\d+)번 응모했어요\.$/, 'Entered $1 time(s).');
    s = s.replace(/^선배가 수락하면 서로의 연락처가 공개돼요\. (\d+)일 동안 응답이 없으면 자동으로 만료돼요\.$/, 'Contact info is revealed once accepted. Unanswered requests expire automatically after $1 days.');
    s = s.replace(/^(\d+)일 안에 응답이 없으면 자동으로 만료돼요\.$/, 'Expires automatically if unanswered within $1 days.');
    s = s.replace(/^선배가 가능한 요일\(([^)]+)\)의 날짜만 보여요\. 월과 일을 눌러 고르고, 후보를 최대 3개까지 넣을 수 있어요\.$/, (_, days) => {
      const enDays = days.split(',').map((x) => DAY_EN[x.trim()] || x.trim()).join(', ');
      return `Only dates matching available days (${enDays}) are shown. Pick up to 3 preferred options.`;
    });
    s = s.replace(/^밥약이 확정될 때마다 1번씩 응모돼요\. 지금까지 전체 (\d+)건 응모됐어요\.$/, 'Each confirmed meal counts as 1 entry. Total entries so far: $1.');
    s = s.replace(/^\(지금 (\d+)명\)$/, '($1 available now)');
    s = s.replace(/^후기 (\d+)개$/, '$1 review(s)');
    s = s.replace(/^·\s*후기 (\d+)개(.*)$/, (_, n, rest) => `· ${n} review(s)${rest ? rest.replace(/(⏰ 약속 시간을 잘 지켜요|😊 친절하고 편했어요|💬 대화가 즐거웠어요|📚 도움 되는 이야기를 들었어요|🍽️ 메뉴·장소를 잘 골랐어요|🙌 또 만나고 싶어요)/g, (m) => EXACT[m] || m) : ''}`);
    s = s.replace(/^(\S.+?) (\d{2})학번 · (.+)$/, (_, d, yr, ago) => `${DEPTS_EN[d] || d} '${yr} · ${translateText(ago)}`);
    s = s.replace(/^⭐ (.+)님이 밥약 후기를 남겼어요\.$/, '⭐ $1 left you a meal review.');
    s = s.replace(/^님과의 밥약 어땠나요\?$/, ' — How was your meal?');
    s = s.replace(/^\(선택, (\d+)자 이내\)$/, '(Optional, up to $1 chars)');
    s = s.replace(/^밥약 날\(([^)]+)\)이 되면 후기를 남길 수 있어요\.$/, (_, d) => `You can leave a review starting on ${translateText(d)}.`);
    s = s.replace(/^후기는 (.+)님 프로필에 공개돼요\. 다른 사람에게는 이름 대신 학과·학번만 보여요\. 한 번 남긴 후기는 고칠 수 없어요\.$/, 'Reviews are shown on $1\'s profile with only your dept & year visible. Submitted reviews cannot be edited.');

    return lead + s + trail;
  }

  function translateTree(root) {
    if (lang !== 'en' || !root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || parent.tagName === 'SCRIPT' || parent.tagName === 'STYLE') continue;
      const next = translateText(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
    }
    root.querySelectorAll('[placeholder]').forEach((el) => {
      const next = translateText(el.getAttribute('placeholder'));
      if (next !== el.getAttribute('placeholder')) el.setAttribute('placeholder', next);
    });
    root.querySelectorAll('optgroup[label]').forEach((el) => {
      const lbl = el.getAttribute('label');
      if (COLLEGES_EN[lbl]) el.setAttribute('label', COLLEGES_EN[lbl]);
    });
  }

  function updateChrome() {
    document.documentElement.lang = lang;
    document.title = lang === 'en' ? 'Yummy - Campus Meal Matching' : '밥약 - 선배와 밥 한 끼';
    const logo = document.querySelector('.logo');
    if (logo) logo.textContent = lang === 'en' ? '🍚 Yummy' : '🍚 밥약';
    const footer = document.querySelector('.footer');
    if (footer) {
      footer.innerHTML =
        lang === 'en'
          ? 'Enjoy your meal on campus 🍚<br>Demo mode · Changes reset automatically on refresh.'
          : '오늘도 맛있는 밥약 되세요 🍚<br>데모 버전 · 새로고침하면 모든 기록이 초기화돼요.';
    }
    const btn = document.getElementById('lang-toggle');
    if (btn) {
      btn.textContent = lang === 'en' ? '한국어' : 'EN';
      btn.title = lang === 'en' ? '한국어로 전환' : 'Switch to English';
      btn.setAttribute('aria-label', btn.title);
    }
  }

  function apply(root) {
    updateChrome();
    if (lang === 'en') {
      translateTree(root || document.getElementById('app'));
      if (!root) translateTree(document.getElementById('nav'));
    }
  }

  function toggle() {
    lang = lang === 'ko' ? 'en' : 'ko';
    updateChrome();
    if (typeof window.rerenderApp === 'function') window.rerenderApp();
  }

  document.addEventListener('DOMContentLoaded', () => {
    updateChrome();
    document.getElementById('lang-toggle')?.addEventListener('click', toggle);
  });

  window.I18n = {
    getLang: () => lang,
    toggle,
    apply,
    text: (s) => (lang === 'en' ? translateText(s) : s),
  };
})();
