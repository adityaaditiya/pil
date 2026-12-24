import { Head, Link, router, useForm, usePage } from "@inertiajs/react";
import Navbar from "@/Components/Landing/Navbar";
import { useEffect, useMemo, useRef, useState } from "react";
// import { Toaster } from "react-hot-toast";
import {
    IconArrowLeft,
    IconArrowRight,
    IconBrandInstagram,
    IconBrandTiktok,
    IconBrandWhatsapp,
    IconCalendarMonth,
    IconCheck,
    IconClock,
    IconCreditCard,
    IconCurrencyDollar,
    IconFilter,
    IconMail,
    IconMapPin,
    IconSparkles,
    IconStar,
    IconUser,
    IconUsers,
    IconYoga,
} from "@tabler/icons-react";
import toast, { Toaster } from "react-hot-toast";

const fallbackMeta = {
    classes: {
        name: "Classes",
        title: "Pilates Classes",
        content: "Temukan kelas pilates terbaik sesuai tujuan latihan Anda.",
    },
    schedule: {
        name: "Schedule",
        title: "Jadwal Kelas",
        content: "Lihat jadwal terbaru dan pilih sesi yang paling cocok.",
    },
    pricing: {
        name: "Pricing",
        title: "Membership Plans",
        content: "Pilih paket membership terbaik untuk kebutuhan Anda.",
    },
    trainers: {
        name: "Trainer",
        title: "Our Trainers",
        content: "Kenali trainer profesional yang siap membimbing Anda.",
    },
    appointment: {
        name: "Appointment",
        title: "Book Your Appointment",
        content: "Pilih layanan, trainer, tanggal, dan checkout sesi pilates Anda dengan alur booking yang praktis.",
    },
    contact: {
        name: "Contact",
        title: "Konsultasi Personal",
        content: "Dapatkan panduan latihan yang tepat. Hubungi tim ahli kami untuk mendiskusikan tujuan kebugaran dan postur tubuh Anda.",
    },
};

const formatRupiah = (value) =>
    new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0,
    }).format(Number(value || 0));

const formatMonthYear = (date) =>
    new Intl.DateTimeFormat("id-ID", {
        month: "short",
        year: "numeric",
    }).format(date);

const formatDayName = (date) =>
    new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
    }).format(date);

const formatDayNumber = (date) =>
    new Intl.DateTimeFormat("id-ID", {
        day: "2-digit",
    }).format(date);

const formatSectionDate = (date) =>
    new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "short",
    }).format(date);

const getDateKey = (date) => {
    const d = new Date(date);
    const year = d.getFullYear();
    // getMonth() dimulai dari 0 (Januari), jadi harus ditambah 1
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
};

const getRemainingSlots = (item) => {
    const toNumber = (value) => {
        const parsed = Number(value);
        return Number.isFinite(parsed) ? parsed : null;
    };

    const remainingSlots = toNumber(item.remaining_slots);
    if (remainingSlots !== null) {
        return Math.max(0, remainingSlots);
    }

    const slotsLeft = toNumber(item.slots_left);
    if (slotsLeft !== null) {
        return Math.max(0, slotsLeft);
    }

    const bookedCount = toNumber(item.booked_count);
    if (bookedCount !== null) {
        return Math.max(0, Number(item.capacity || 0) - bookedCount);
    }

    return Number(item.capacity || 0);
};

// const imageUrl = (folder, file) => (file ? `/storage/${folder}/${file}` : null);

const imageUrl = (folder, file) => {
    if (!file) return null;
    // Jika data berasal dari profil user/pelanggan, gunakan folder customers
    const targetFolder = folder === 'trainers' ? 'customers' : folder;
    return `/storage/${targetFolder}/${file}`;
};

const contactFaqs = [
    {
        question: "Apakah saya perlu reservasi sebelum datang ke studio?",
        answer: "Ya, kami menyarankan reservasi terlebih dahulu agar Anda mendapatkan slot kelas, trainer, dan waktu yang paling sesuai.",
    },
    {
        question: "Apakah tersedia kelas untuk pemula?",
        answer: "Tentu. Tim kami memiliki kelas beginner friendly dan private session untuk membantu Anda mulai dengan aman dan nyaman.",
    },
    {
        question: "Bagaimana cara menghubungi admin untuk konsultasi jadwal?",
        answer: "Anda dapat menghubungi kami melalui WhatsApp, email, atau DM Instagram dan TikTok untuk respon yang lebih cepat pada jam operasional.",
    },
    {
        question: "Apakah lokasi studio mudah ditemukan?",
        answer: "Lokasi studio tersedia pada embedded Google Maps di halaman ini agar Anda bisa langsung membuka navigasi menuju studio.",
    },
];

// contactInfo moved inside the component to access usePage().props

const getDaysInMonth = (year, month) => {
    const date = new Date(year, month, 1);
    const days = [];
    // Ambil hari-hari dari bulan sebelumnya untuk mengisi gap (jika ingin pas hari Senin)
    // Tapi untuk versi simpel, kita mulai dari tanggal 1:
    while (date.getMonth() === month) {
        days.push(new Date(date));
        date.setDate(date.getDate() + 1);
    }
    return days;
};

export default function WelcomeSection({
    page,
    pageKey,
    menuItems,
    classes = [],
    schedules = [],
    memberships = [],
    trainers = [],
    paymentGateways = [],
    appointmentClasses = [],
    appointmentSlots = [],
    appointmentSessionOptions = [],
    appointmentAvailableMemberships = [],
    requiredQuestionnaire = { should_show: false, questions: [] },
    initialFilters = {},
}) {
    const [showFilters, setShowFilters] = useState(false);
    const [classNameFilter, setClassNameFilter] = useState(initialFilters.className || "");
    const [difficultyFilter, setDifficultyFilter] = useState(initialFilters.difficulty || "");
    const [trainerFilter, setTrainerFilter] = useState(initialFilters.trainer || "");
    const [classCategoryFilter, setClassCategoryFilter] = useState(initialFilters.classCategory || "");
    const [activeDateKey, setActiveDateKey] = useState("");
    const [selectedMonthAnchor, setSelectedMonthAnchor] = useState(null);
    const dateStripRef = useRef(null);
    const { auth, flash, errors, landingPageSetting } = usePage().props;
    
    const formatWhatsappLink = (number) => {
        if (!number) return "";
        let formatted = number.replace(/\D/g, "");
        if (formatted.startsWith("0")) {
            formatted = "62" + formatted.slice(1);
        }
        return `https://wa.me/${formatted}`;
    };

    const contactInfo = {
        email: landingPageSetting?.email || "oropadeltegal@gmail.com",
        address: landingPageSetting?.address || "Jl. Layur No. 08, Tegalsari, Kec. Tegal Barat, Kota Tegal, Jawa Tengah 52111",
        hours: landingPageSetting?.operational_hours || "Senin - Sabtu, 07:00 - 19:00 WIB (Public Holiday Closed)",
        phone: landingPageSetting?.phone || "628213003567",
        instagramUrl: landingPageSetting?.instagram_url || "https://www.instagram.com/orostudio.tegal/",
        tiktokUrl: landingPageSetting?.tiktok_url || "https://www.tiktok.com/@oropilatesstudio",
        whatsappUrl: landingPageSetting?.whatsapp_number ? formatWhatsappLink(landingPageSetting.whatsapp_number) : "https://wa.me/628213003567",
        mapsEmbedUrl: landingPageSetting?.embed_maps || "https://www.google.com/maps/embed?pb=!1m14!1m8!1m3!1d247.57918158921566!2d109.1340997!3d-6.8585801!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e6fb7beb29c510d%3A0x668f24c80b9bc7fc!2sORO%20Pilates%20Studio!5e0!3m2!1sid!2ssg!4v1778299454810!5m2!1sid!2ssg",
    };
    // Di dekat useRef lainnya
    const dateInputRef = useRef(null); // Tambahkan ini
    const [selectedServiceId, setSelectedServiceId] = useState(appointmentSessionOptions[0]?.id || "");
    const [selectedTrainerId, setSelectedTrainerId] = useState(trainers[0] ? String(trainers[0].id) : "");
    const [selectedAppointmentClassId, setSelectedAppointmentClassId] = useState("");
    const [selectedAppointmentDate, setSelectedAppointmentDate] = useState("");
        // Tambahkan di deretan useState
    const [currentMonth, setCurrentMonth] = useState(new Date().getMonth());
    const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
    const [selectedAppointmentPaymentType, setSelectedAppointmentPaymentType] = useState("credit");
    const [selectedAppointmentPaymentGateway, setSelectedAppointmentPaymentGateway] = useState(paymentGateways[0]?.value || "");
    const [selectedAppointmentMembershipId, setSelectedAppointmentMembershipId] = useState("");
    const [showAppointmentConfirmModal, setShowAppointmentConfirmModal] = useState(false);
    const [isAppointmentQuestionnaireOpen, setIsAppointmentQuestionnaireOpen] = useState(false);

    const calendarDays = useMemo(() => {
        return getDaysInMonth(currentYear, currentMonth);
    }, [currentMonth, currentYear]);

    const handlePrevMonth = () => {
        if (currentMonth === 0) {
            setCurrentMonth(11);
            setCurrentYear(currentYear - 1);
        } else {
            setCurrentMonth(currentMonth - 1);
        }
    };

    const handleNextMonth = () => {
        if (currentMonth === 11) {
            setCurrentMonth(0);
            setCurrentYear(currentYear + 1);
        } else {
            setCurrentMonth(currentMonth + 1);
        }
    };
    const [selectedAppointmentTime, setSelectedAppointmentTime] = useState("");
    const appointmentQuestionnaireQuestions = requiredQuestionnaire?.questions ?? [];
    const shouldShowAppointmentQuestionnaire = Boolean(requiredQuestionnaire?.should_show) && appointmentQuestionnaireQuestions.length > 0;
    const initialAppointmentQuestionnaireAnswers = useMemo(() =>
        appointmentQuestionnaireQuestions.reduce((acc, question) => {
            acc[question.id] = question.answer ?? (question.input_type === "checkbox" ? [] : "");
            return acc;
        }, {}),
    [appointmentQuestionnaireQuestions]);
    const { data: appointmentQuestionnaireData, setData: setAppointmentQuestionnaireData, post: postAppointmentQuestionnaire, processing: processingAppointmentQuestionnaire } = useForm({
        answers: initialAppointmentQuestionnaireAnswers,
    });

    useEffect(() => {
        if (pageKey === "appointment" && selectedAppointmentDate) {
            const dateObj = new Date(selectedAppointmentDate);
            // Pastikan date valid sebelum update state
            if (!isNaN(dateObj.getTime())) {
                setCurrentMonth(dateObj.getMonth());
                setCurrentYear(dateObj.getFullYear());
            }
        }
    }, [selectedAppointmentDate, pageKey]);

    useEffect(() => {
    if (flash?.success) {
        toast.success(flash.success);
    }
    if (flash?.error) {
        toast.error(flash.error);
    }
}, [flash]);

    const handleCalendarChange = (e) => {
    const selectedDate = e.target.value; // Format: YYYY-MM-DD
    if (selectedDate) {
        handleDateClick(selectedDate);
    }
};

    const meta = page || fallbackMeta[pageKey] || {
        name: "Welcome",
        title: usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio",
        content: "Selamat datang di " + (usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio") + ".",
    };

    const shouldShowFilter = pageKey === "classes" || pageKey === "schedule";

    useEffect(() => {
        if (shouldShowFilter && (initialFilters.className || initialFilters.difficulty || initialFilters.trainer || initialFilters.classCategory)) {
            setShowFilters(true);
        }
    }, [shouldShowFilter, initialFilters.className, initialFilters.difficulty, initialFilters.trainer, initialFilters.classCategory]);

    const difficultyOptions = useMemo(() => {
        const source = pageKey === "classes" ? classes : schedules;
        return [...new Set(
            source
                .map((item) =>
                    pageKey === "classes"
                        ? item.difficulty_level
                        : item.pilates_class?.difficulty_level
                )
                .filter(Boolean)
        )];
    }, [pageKey, classes, schedules]);

    const classNameOptions = useMemo(() => {
        const source = pageKey === "classes" ? classes : schedules;
        return [...new Set(
            source
                .map((item) => (pageKey === "classes" ? item.name : item.pilates_class?.name))
                .filter(Boolean)
        )];
    }, [pageKey, classes, schedules]);

    const trainerOptions = useMemo(
        () => [...new Set(schedules.map((item) => item.trainer?.name).filter(Boolean))],
        [schedules]
    );

    const classCategoryOptions = useMemo(() => {
        if (pageKey === "classes") {
            return [...new Set(classes.map((item) => item.class_category?.name).filter(Boolean))];
        }

        return [...new Set(schedules.map((item) => item.pilates_class?.class_category?.name).filter(Boolean))];
    }, [pageKey, classes, schedules]);

    const hasActiveFilters = Boolean(classNameFilter || difficultyFilter || trainerFilter || classCategoryFilter);
    const navItems = useMemo(() => {
    // 1. Definisikan menu yang WAJIB ada
        const requiredItems = [
            { name: "Classes", key: "classes" },
            { name: "Schedule", key: "schedule" },
            { name: "Pricing", key: "pricing" },
            { name: "Trainers", key: "trainers" }, // Menggunakan 'trainers' secara konsisten
            { name: "Appointment", key: "appointment" },
            { name: "Contact", key: "contact" }
        ];

        // 2. Filter & Transformasi menuItems yang datang dari props/API
        const filteredItems = menuItems
            .filter((item) => !["home", "about", "testimonials"].includes(item.key))
            .map((item) => (item.key === "trainer" ? { ...item, key: "trainers" } : item));

        // 3. Gabungkan menuItems yang ada dengan requiredItems
        // Kita gunakan Map untuk memastikan tidak ada key yang duplikat
        const mergedMap = new Map();
        
        // Masukkan item wajib dulu
        requiredItems.forEach(item => mergedMap.set(item.key, item));
        
        // Masukkan item dari props (jika ada data tambahan atau ingin menimpa)
        filteredItems.forEach(item => mergedMap.set(item.key, item));

        const finalItems = Array.from(mergedMap.values());

        // 4. Pastikan urutan spesifik (opsional): Home selalu di depan
        return [{ name: "Home", key: "home" }, ...finalItems];
    }, [menuItems]);

    const filteredClasses = useMemo(() => {
        return classes.filter((classItem) => {
            const matchClassName = !classNameFilter || classItem.name === classNameFilter;
            const matchDifficulty = !difficultyFilter || classItem.difficulty_level === difficultyFilter;
            const matchCategory = !classCategoryFilter || classItem.class_category?.name === classCategoryFilter;

            return matchClassName && matchDifficulty && matchCategory;
        });
    }, [classes, classNameFilter, difficultyFilter, classCategoryFilter]);

    const filteredSchedules = useMemo(() => {
        return schedules.filter((item) => {
            const className = item.pilates_class?.name || "";
            const difficultyLevel = item.pilates_class?.difficulty_level || "";
            const trainerName = item.trainer?.name || "";
            const classCategory = item.pilates_class?.class_category?.name || "";
            const matchClassName = !classNameFilter || className === classNameFilter;
            const matchDifficulty = !difficultyFilter || difficultyLevel === difficultyFilter;
            const matchTrainer = !trainerFilter || trainerName === trainerFilter;
            const matchClassCategory = !classCategoryFilter || classCategory === classCategoryFilter;

            return matchClassName && matchDifficulty && matchTrainer && matchClassCategory;
        });
    }, [schedules, classNameFilter, difficultyFilter, trainerFilter, classCategoryFilter]);

    const dateNavigatorDates = useMemo(() => {
    if (pageKey !== "schedule") {
        return [];
    }

    // Set "hari ini" sebagai titik mulai (jam 00:00:00)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Buat array berisi 14 hari ke depan dari hari ini
    return Array.from({ length: 30 }, (_, index) => {
        const next = new Date(today);
        next.setDate(today.getDate() + index);
        return next;
    });
}, [pageKey]); // Hapus filteredSchedules dari dependency agar tidak berubah-ubah saat filter dipakai

    const schedulesByDate = useMemo(() => {
        if (pageKey !== "schedule") {
            return [];
        }

        const groupedMap = filteredSchedules.reduce((acc, item) => {
            const key = getDateKey(item.start_at);

            if (!acc.has(key)) {
                acc.set(key, []);
            }

            acc.get(key).push(item);
            return acc;
        }, new Map());

        return dateNavigatorDates.map((date) => {
            const key = getDateKey(date);
            const items = (groupedMap.get(key) || []).sort((a, b) => new Date(a.start_at) - new Date(b.start_at));

            return {
                key,
                date,
                items,
            };
        });
    }, [pageKey, filteredSchedules, dateNavigatorDates]);

    useEffect(() => {
    if (pageKey !== "schedule" || dateNavigatorDates.length === 0) {
        return;
    }

    const todayKey = getDateKey(new Date());
    // Cek apakah hari ini ada dalam daftar (pasti ada karena kita set di urutan ke-0)
    setActiveDateKey(todayKey);
    setSelectedMonthAnchor(dateNavigatorDates[0]);
}, [pageKey, dateNavigatorDates]);

// Tambahkan useEffect ini untuk menggeser navigator secara otomatis
useEffect(() => {
    if (activeDateKey && dateStripRef.current) {
        // Cari elemen tombol yang sedang aktif berdasarkan data-key (kita perlu menambah atribut ini nanti)
        const activeElement = dateStripRef.current.querySelector(`[data-nav-key="${activeDateKey}"]`);
        
        if (activeElement) {
            activeElement.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "center", // Ini yang membuat tombol aktif bergeser ke tengah
            });
        }
    }
}, [activeDateKey]);

    useEffect(() => {
        const updatedAnswers = { ...appointmentQuestionnaireData.answers };
        let hasChanges = false;

        appointmentQuestionnaireQuestions.forEach((question) => {
            if (!(question.id in updatedAnswers)) {
                updatedAnswers[question.id] = question.answer ?? (question.input_type === "checkbox" ? [] : "");
                hasChanges = true;
            }
        });

        if (hasChanges) {
            setAppointmentQuestionnaireData("answers", updatedAnswers);
        }
    }, [appointmentQuestionnaireQuestions]);

    useEffect(() => {
        if (pageKey !== "schedule" || schedulesByDate.length === 0) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                const visibleEntries = entries
                    .filter((entry) => entry.isIntersecting)
                    .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

                if (visibleEntries.length === 0) {
                    return;
                }

                const nextKey = visibleEntries[0].target.getAttribute("data-date-key");

                if (nextKey) {
                    setActiveDateKey(nextKey);
                    const matchedDate = dateNavigatorDates.find((date) => getDateKey(date) === nextKey);
                    if (matchedDate) {
                        setSelectedMonthAnchor(matchedDate);
                    }
                }
            },
            {
                root: null,
                rootMargin: "-30% 0px -55% 0px",
                threshold: [0.2, 0.4, 0.65],
            }
        );

        const sections = Array.from(document.querySelectorAll("[data-schedule-day-section='true']"));
        sections.forEach((section) => observer.observe(section));

        return () => observer.disconnect();
    }, [pageKey, schedulesByDate, dateNavigatorDates]);

    const scrollDateStrip = (direction) => {
        if (!dateStripRef.current) {
            return;
        }

        const amount = Math.max(220, dateStripRef.current.clientWidth * 0.5);
        dateStripRef.current.scrollBy({
            left: direction === "left" ? -amount : amount,
            behavior: "smooth",
        });
    };

    const handleDateClick = (dateKey) => {
        const section = document.getElementById(`schedule-day-${dateKey}`);

        if (!section) {
            return;
        }

        setActiveDateKey(dateKey);

        const matchedDate = dateNavigatorDates.find((date) => getDateKey(date) === dateKey);
        if (matchedDate) {
            setSelectedMonthAnchor(matchedDate);
        }

        const stickyHeaderOffset = 190;
        const targetY = section.getBoundingClientRect().top + window.scrollY - stickyHeaderOffset;
        window.scrollTo({ top: targetY, behavior: "smooth" });
    };

    const appointmentTrainerChoices = useMemo(() => ([
        
        ...trainers.map((trainer) => ({
            id: String(trainer.id),
            name: trainer.name,
            expertise: trainer.expertise || "Trainer Pilates",
        })),
    ]), [trainers]);

    const appointmentClassOptions = useMemo(() => appointmentClasses.map((classItem) => ({
        id: String(classItem.id),
        name: classItem.name,
        description: classItem.about || "belum ada deskripsi",
    })), [appointmentClasses]);

    const appointmentDates = useMemo(() => {
        const uniqueDates = [...new Set(
            appointmentSlots
                .filter((slot) => slot?.is_available)
                .map((slot) => slot?.date_key)
                .filter(Boolean)
        )];

        return uniqueDates
            .map((dateKey) => new Date(`${dateKey}T00:00:00`))
            .sort((a, b) => a - b);
    }, [appointmentSlots]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        if (!selectedAppointmentDate && appointmentDates[0]) {
            setSelectedAppointmentDate(getDateKey(appointmentDates[0]));
        }
    }, [pageKey, selectedAppointmentDate, appointmentDates]);

    const appointmentServices = useMemo(() => appointmentSessionOptions.map((option) => {
        const isRange = Number(option.price_min) !== Number(option.price_max);

        return {
            id: String(option.id),
            name: option.name,
            description: option.description || "Sesi latihan pilates tersedia sesuai jadwal appointment.",
            paymentMethods: option.payment_methods || [],
            price: Number(option.price_min || 0),
            priceLabel: isRange
                ? `${formatRupiah(option.price_min)} - ${formatRupiah(option.price_max)}`
                : formatRupiah(option.price_min),
        };
    }), [appointmentSessionOptions]);

    const selectedService = useMemo(() => appointmentServices.find((service) => service.id === selectedServiceId) || appointmentServices[0], [selectedServiceId, appointmentServices]);

    const filteredAppointmentSlots = useMemo(() => {
        const now = new Date();

        return appointmentSlots.filter((slot) => {
            if (!slot?.is_available) {
                return false;
            }

            if (selectedServiceId && !(slot.session_options || []).some((option) => String(option.appointment_session_id) === String(selectedServiceId))) {
                return false;
            }

            if (selectedAppointmentClassId && String(slot.pilates_class_id) !== String(selectedAppointmentClassId)) {
                return false;
            }

            if (selectedTrainerId && !(slot.trainer_ids || []).includes(String(selectedTrainerId))) {
                return false;
            }

            if (!slot.date_key || !slot.start_time) {
                return false;
            }

            const slotDateTime = new Date(`${slot.date_key}T${slot.start_time}:00`);
            return slotDateTime >= now;
        });
    }, [appointmentSlots, selectedServiceId, selectedAppointmentClassId, selectedTrainerId]);

    const availableDateKeys = useMemo(() => [...new Set(filteredAppointmentSlots.map((slot) => slot.date_key))], [filteredAppointmentSlots]);

    const availableAppointmentHours = useMemo(() => {
        if (!selectedAppointmentDate) {
            return [];
        }

        return [...new Set(
            filteredAppointmentSlots
                .filter((slot) => slot.date_key === selectedAppointmentDate)
                .map((slot) => slot.start_time)
                .filter(Boolean)
        )].sort();
    }, [filteredAppointmentSlots, selectedAppointmentDate]);

    const selectedAppointmentSlot = useMemo(() => {
        if (!selectedAppointmentDate || !selectedAppointmentTime) {
            return null;
        }

        return filteredAppointmentSlots.find((slot) => (
            slot.date_key === selectedAppointmentDate && slot.start_time === selectedAppointmentTime
        )) || null;
    }, [filteredAppointmentSlots, selectedAppointmentDate, selectedAppointmentTime]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        if (!selectedServiceId && appointmentServices[0]) {
            setSelectedServiceId(appointmentServices[0].id);
        }
    }, [pageKey, selectedServiceId, appointmentServices]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        if (!selectedAppointmentDate || !availableDateKeys.includes(selectedAppointmentDate)) {
            setSelectedAppointmentDate(availableDateKeys[0] || "");
        }
    }, [pageKey, selectedAppointmentDate, availableDateKeys]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        if (!availableAppointmentHours.includes(selectedAppointmentTime)) {
            setSelectedAppointmentTime(availableAppointmentHours[0] || "");
        }
    }, [pageKey, availableAppointmentHours, selectedAppointmentTime]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        if (!selectedAppointmentClassId && appointmentClassOptions[0]) {
            setSelectedAppointmentClassId(appointmentClassOptions[0].id);
        }
    }, [pageKey, selectedAppointmentClassId, appointmentClassOptions]);

    useEffect(() => {
        if (pageKey !== "appointment") {
            return;
        }

        const trainerExists = appointmentTrainerChoices.some((trainer) => trainer.id === selectedTrainerId);
        if (!trainerExists) {
            setSelectedTrainerId(appointmentTrainerChoices[0]?.id || "");
        }
    }, [pageKey, appointmentTrainerChoices, selectedTrainerId]);

    const selectedAppointmentTrainer = appointmentTrainerChoices.find((trainer) => trainer.id === selectedTrainerId)
        || appointmentTrainerChoices[0]
        || null;
    const selectedAppointmentDateLabel = selectedAppointmentDate
        ? formatSectionDate(new Date(`${selectedAppointmentDate}T00:00:00`))
        : "Pilih tanggal";

    const selectedAppointmentSessionOption = useMemo(() => {
        if (!selectedAppointmentSlot) {
            return null;
        }

        return (selectedAppointmentSlot.session_options || []).find(
            (option) => String(option.appointment_session_id) === String(selectedServiceId)
        ) || null;
    }, [selectedAppointmentSlot, selectedServiceId]);

    const canShowAppointmentPrice = Boolean(selectedAppointmentSlot && selectedAppointmentClassId && selectedTrainerId && selectedAppointmentTime);
    const appointmentDropInPrice = Number(selectedAppointmentSessionOption?.price_drop_in || 0);
    const appointmentCreditCost = Number(selectedAppointmentSessionOption?.price_credit || 0);
    const appointmentDurationMinutes = Number(selectedAppointmentSlot?.duration_minutes || 0);

    const appointmentPaymentConfig = useMemo(() => {
        const paymentMethod = selectedAppointmentSessionOption?.payment_method || "";
        const canUseCredit = paymentMethod === "credit_only" || paymentMethod === "allow_drop_in";
        const canUseDropIn = paymentMethod === "allow_drop_in";

        return {
            canUseCredit,
            canUseDropIn,
        };
    }, [selectedAppointmentSessionOption]);

    useEffect(() => {
        if (!appointmentPaymentConfig.canUseCredit && appointmentPaymentConfig.canUseDropIn) {
            setSelectedAppointmentPaymentType("drop_in");
            return;
        }

        if (appointmentPaymentConfig.canUseCredit) {
            setSelectedAppointmentPaymentType((prev) => {
                if (prev === "drop_in" && !appointmentPaymentConfig.canUseDropIn) {
                    return "credit";
                }

                return prev || "credit";
            });
        }
    }, [appointmentPaymentConfig]);

    useEffect(() => {
        if (!paymentGateways.some((gateway) => gateway.value === selectedAppointmentPaymentGateway)) {
            setSelectedAppointmentPaymentGateway(paymentGateways[0]?.value || "");
        }
    }, [paymentGateways, selectedAppointmentPaymentGateway]);

    const selectedDropInGatewayLabel = useMemo(() => {
        if (!selectedAppointmentPaymentGateway) {
            return "Drop-in";
        }

        const selectedGateway = paymentGateways.find((gateway) => gateway.value === selectedAppointmentPaymentGateway);
        return selectedGateway?.label || selectedGateway?.name || selectedGateway?.value || "Drop-in";
    }, [paymentGateways, selectedAppointmentPaymentGateway]);

    const appointmentSummaryPaymentLabel = useMemo(() => {
        if (!canShowAppointmentPrice || !selectedAppointmentSessionOption) {
            return "-";
        }

        if (selectedAppointmentPaymentType === "drop_in" && appointmentPaymentConfig.canUseDropIn) {
            return `Drop-in (${selectedDropInGatewayLabel})`;
        }

        if (appointmentPaymentConfig.canUseCredit) {
            return "Credit Membership";
        }

        return "-";
    }, [canShowAppointmentPrice, selectedAppointmentSessionOption, selectedAppointmentPaymentType, appointmentPaymentConfig, selectedDropInGatewayLabel]);

    const membershipOptionsForSelectedClass = useMemo(() => {
        if (!selectedAppointmentClassId) {
            return [];
        }

        return (appointmentAvailableMemberships || [])
            .map((membership) => {
                const rule = (membership.class_rules || []).find(
                    (item) => String(item.pilates_class_id) === String(selectedAppointmentClassId)
                );

                if (!rule || Number(rule.credit_cost || 0) <= 0) {
                    return null;
                }

                return {
                    id: String(membership.id),
                    planName: membership.plan_name,
                    creditsRemaining: Number(membership.credits_remaining || 0),
                    creditCost: Number(rule.credit_cost || 0),
                    expiresAt: membership.expires_at,
                };
            })
            .filter(Boolean);
    }, [appointmentAvailableMemberships, selectedAppointmentClassId]);

    useEffect(() => {
        if (!membershipOptionsForSelectedClass.some((membership) => membership.id === selectedAppointmentMembershipId)) {
            setSelectedAppointmentMembershipId(membershipOptionsForSelectedClass[0]?.id || "");
        }
    }, [membershipOptionsForSelectedClass, selectedAppointmentMembershipId]);

    const selectedMembershipOption = membershipOptionsForSelectedClass.find((membership) => membership.id === selectedAppointmentMembershipId) || null;
    const hasMembershipCreditForSelection = membershipOptionsForSelectedClass.length > 0;
    const hasEnoughCreditForSession = selectedMembershipOption
        ? Number(selectedMembershipOption.creditsRemaining || 0) >= appointmentCreditCost
        : false;

    const processAppointmentCheckout = () => {
        if (!auth?.user) {
            router.get(route("login", { redirect: route("welcome.page", "appointment", false) }));
            return;
        }

        if (!selectedAppointmentSlot || !selectedServiceId) {
            return;
        }

        const payload = {
            appointment_session_id: Number(selectedServiceId),
            trainer_id: Number(selectedTrainerId),
            payment_type: selectedAppointmentPaymentType,
            payment_method: selectedAppointmentPaymentType === "drop_in" ? selectedAppointmentPaymentGateway : null,
            user_membership_id: selectedAppointmentPaymentType === "credit" ? Number(selectedAppointmentMembershipId) : null,
        };

        router.post(route("welcome.appointment-payment.process", selectedAppointmentSlot.id), payload, {
            preserveScroll: true,
            onFinish: () => setShowAppointmentConfirmModal(false),
        });
    };

    const showCashierOnlyNotice =
        selectedAppointmentPaymentType === "drop_in" &&
        ["debit", "credit_card"].includes(selectedAppointmentPaymentGateway);

    const showQrisNotice =
        selectedAppointmentPaymentType === "drop_in" &&
        selectedAppointmentPaymentGateway === "qris";

    const submitAppointmentCheckout = () => {
        if (!auth?.user) {
            router.get(route("login", { redirect: route("welcome.page", "appointment", false) }));
            return;
        }

        if (!selectedAppointmentSlot || !selectedServiceId) {
            return;
        }

        if (shouldShowAppointmentQuestionnaire) {
            setIsAppointmentQuestionnaireOpen(true);
            return;
        }

        setShowAppointmentConfirmModal(true);
    };

    const onAppointmentQuestionnaireCheckboxChange = (questionId, option, checked) => {
        const current = appointmentQuestionnaireData.answers[questionId] || [];
        const next = checked ? [...current, option] : current.filter((item) => item !== option);
        setAppointmentQuestionnaireData("answers", { ...appointmentQuestionnaireData.answers, [questionId]: next });
    };

    const submitAppointmentQuestionnaire = (event) => {
        event.preventDefault();

        postAppointmentQuestionnaire(route("welcome.appointment-questionnaire.submit"), {
            preserveScroll: true,
            onSuccess: () => {
                setIsAppointmentQuestionnaireOpen(false);
                setShowAppointmentConfirmModal(true);
            },
        });
    };

    const [selectedTrainer, setSelectedTrainer] = useState(null);


    return (
        <>
            <Head title={`${meta.name} | ${usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio"}`} />
            <Toaster 
                position="top-right" 
                toastOptions={{ 
                    className: "text-sm", 
                    duration: 3000,
                    style: {
                        background: '#363636',
                        color: '#fff',
                    },
                }} 
            />
            <div className="min-h-screen bg-gradient-to-b from-wellness-beige to-white text-wellness-text">
                <Navbar navItems={navItems} currentKey={pageKey} />

                <section className="mx-auto max-w-6xl px-4 py-12">
                    <Link href={route("welcome")} className="relative z-10 mb-8 inline-flex items-center gap-2 text-sm text-primary-600 cursor-pointer">
                        <IconArrowLeft size={16} /> Kembali ke Home
                    </Link>
                    {/* <div className="rounded-3xl border border-primary-100 bg-white p-8 shadow-sm">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-600">{(usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio")}</p>
                                <h1 className="mt-4 text-3xl font-bold md:text-4xl">{meta.title}</h1>
                                <p className="mt-4 max-w-3xl text-wellness-muted">{meta.content}</p>
                            </div> */}
                    <div className="rounded-3xl border relative bg-gradient-to-br from-slate-950 via-slate-900 to-primary-900 p-8 text-white">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                            <div>
                                    <p className="text-xs uppercase tracking-[0.28em] text-primary-100">{(usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio")}</p>
                                    <h1 className="mt-4 text-3xl font-bold md:text-4xl">{meta.title}</h1>
                                    <p className="mt-2 max-w-3xl text-white">{meta.content}</p>
                            </div>

                            {shouldShowFilter && (
                                <button
                                    type="button"
                                    onClick={() => setShowFilters((prev) => !prev)}
                                    className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                                        showFilters || hasActiveFilters
                                            ? "border-primary-200 bg-primary-50 text-primary-700"
                                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                                    }`}
                                >
                                    <IconFilter size={18} />
                                    <span>Filter</span>
                                    {hasActiveFilters && <span className="h-2 w-2 rounded-full bg-primary-500" />}
                                </button>
                            )}
                        </div>

                        {shouldShowFilter && showFilters && (
                            <div className="mt-6 rounded-2xl border border-primary-100 bg-primary-50/40 p-4">
                                <div className={`grid gap-4 ${pageKey === "schedule" ? "md:grid-cols-2 xl:grid-cols-4" : "md:grid-cols-2"}`}>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-white">Nama Kelas</label>
                                        {/* text-slate-700 */}
                                        <select
                                            value={classNameFilter}
                                            onChange={(event) => setClassNameFilter(event.target.value)}
                                            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                                        >
                                            <option value="">Semua kelas</option>
                                            {classNameOptions.map((name) => (
                                                <option key={name} value={name}>
                                                    {name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                                <label className="mb-2 block text-sm font-medium text-white">Kategori Kelas</label>
                                                <select
                                                    value={classCategoryFilter}
                                                    onChange={(event) => setClassCategoryFilter(event.target.value)}
                                                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                                                >
                                                    <option value="">Semua kategori</option>
                                                    {classCategoryOptions.map((category) => (
                                                        <option key={category} value={category}>
                                                            {category}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                    <div>
                                        <label className="mb-2 block text-sm font-medium text-white">Difficulty Level</label>
                                        <select
                                            value={difficultyFilter}
                                            onChange={(event) => setDifficultyFilter(event.target.value)}
                                            className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                                        >
                                            <option value="">Semua level</option>
                                            {difficultyOptions.map((level) => (
                                                <option key={level} value={level}>
                                                    {level}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    {pageKey === "schedule" && (
                                        <>
                                            <div>
                                                <label className="mb-2 block text-sm font-medium text-white">Trainer</label>
                                                {/* text-slate-700 */}
                                                <select
                                                    value={trainerFilter}
                                                    onChange={(event) => setTrainerFilter(event.target.value)}
                                                    className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-slate-800 focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20"
                                                >
                                                    <option value="">Semua trainer</option>
                                                    {trainerOptions.map((trainer) => (
                                                        <option key={trainer} value={trainer}>
                                                            {trainer}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </section>

                {pageKey === "classes" && (
                    <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 md:grid-cols-2 lg:grid-cols-3">
                        {filteredClasses.length === 0 && <p className="text-wellness-muted">Tidak ada data classes sesuai filter.</p>}
                        {filteredClasses.map((classItem) => (
                            <article key={classItem.id} className="flex h-full flex-col overflow-hidden rounded-3xl border border-primary-100 bg-white shadow-sm">
                                {classItem.image && (
                                    <img src={imageUrl("classes", classItem.image)} alt={classItem.name} className="h-52 w-full object-cover" />
                                )}
                                <div className="flex flex-col h-full p-6">
                                    <div className="space-y-3">
                                        <h3 className="text-xl font-semibold">{classItem.name}</h3>

                                        <div className="flex flex-wrap gap-2 text-xs">
                                            <span className="rounded-full bg-primary-50 px-3 py-1">{classItem.duration} menit</span>
                                            <span className="rounded-full bg-primary-50 px-3 py-1">{classItem.difficulty_level}</span>
                                            {/* <span className="rounded-full bg-primary-50 px-3 py-1">{classItem.class_category?.name}</span> */}
                                        </div>
                                        {/* <p className="text-sm text-wellness-muted">Trainer: {classItem.trainers.map((trainer) => trainer.name).join(", ") || "-"}</p> */}
                                        {/* <p className="font-semibold text-primary-600">{formatRupiah(classItem.price)}</p> */}
                                        <p className="overflow-hidden text-ellipsis text-justify text-sm text-wellness-muted [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:3]">{classItem.about}</p>
                                    </div>

                                    <div className="mt-auto pt-5">
                                        <Link
                                            href={route("welcome.class-detail", classItem.id)}
                                            className="inline-flex items-center rounded-full bg-primary-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-primary-700"
                                        >
                                            Lihat Selengkapnya
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        ))}
                    </section>
                )}

                {pageKey === "schedule" && (
                    <section className="mx-auto max-w-6xl px-4 pb-16">
                        {schedulesByDate.length === 0 && <p className="text-wellness-muted">Tidak ada data schedule sesuai filter.</p>}

                        {schedulesByDate.length > 0 && (
                            <div className="space-y-6">
                                <div className="sticky top-20 z-30 rounded-3xl border border-primary-100 bg-white/95 p-4 shadow-md backdrop-blur">
                                    <div className="mb-4 flex items-center justify-between gap-3">
                                        {/* GANTI <p> MENJADI <div> */}
                                    <div className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                                        <span>
                                            {formatMonthYear(selectedMonthAnchor || dateNavigatorDates[0])}
                                        </span>
                                        
                                        <div className="relative inline-flex">
                                            <button
                                                type="button"
                                                onClick={() => dateInputRef.current?.showPicker()}
                                                className="inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-primary-50 hover:text-primary-700"
                                                aria-label="Open date picker"
                                            >
                                                <IconCalendarMonth size={20} />
                                            </button>

                                            <input
                                                ref={dateInputRef}
                                                type="date"
                                                // Batasi pilihan: Minimal hari ini, Maksimal 30 hari ke depan
                                                min={new Date().toISOString().split("T")[0]}
                                                max={new Date(new Date().setDate(new Date().getDate() + 29)).toISOString().split("T")[0]}
                                                onChange={handleCalendarChange}
                                                className="absolute inset-0 w-0 h-0 opacity-0 pointer-events-none"
                                            />
                                        </div>
                                    </div>
                                        
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            onClick={() => scrollDateStrip("left")}
                                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-primary-200 hover:text-primary-700"
                                            aria-label="Geser tanggal ke kiri"
                                        >
                                            <IconArrowLeft size={18} />
                                        </button>

                                        <div ref={dateStripRef} className="flex snap-x snap-mandatory gap-2 overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                                            {dateNavigatorDates.map((date) => {
                                                const key = getDateKey(date);
                                                const isActive = activeDateKey === key;

                                                return (
                                                    <button
                                                        key={key}
                                                        data-nav-key={key} // TAMBAHKAN BARIS INI
                                                        type="button"
                                                        onClick={() => handleDateClick(key)}
                                                        className={`min-w-24 snap-start rounded-2xl border px-3 py-2 text-center transition ${
                                                            isActive
                                                                ? "border-primary-200 bg-primary-600 text-white shadow"
                                                                : "border-slate-200 bg-white text-slate-700 hover:border-primary-200 hover:bg-primary-50"
                                                        }`}
                                                    >
                                                        <p className={`text-xs capitalize ${isActive ? "text-primary-50" : "text-slate-500"}`}>
                                                            {formatDayName(date)}
                                                        </p>
                                                        <p className="mt-1 text-lg font-semibold">{formatDayNumber(date)}</p>
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => scrollDateStrip("right")}
                                            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition hover:border-primary-200 hover:text-primary-700"
                                            aria-label="Geser tanggal ke kanan"
                                        >
                                            <IconArrowRight size={18} />
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-10">
                                    {schedulesByDate.map((group) => (
                                        <section
                                            key={group.key}
                                            id={`schedule-day-${group.key}`}
                                            data-date-key={group.key}
                                            data-schedule-day-section="true"
                                            className="scroll-mt-52"
                                        >
                                            <h3 className="mb-4 text-base font-semibold text-slate-800 md:text-lg">
                                                {formatSectionDate(group.date)} — {group.items.length} classes
                                            </h3>

                                            <div className="space-y-4">
                                                {group.items.length === 0 && (
                                                    <article className="rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-sm text-wellness-muted">
                                                        Belum ada kelas pada tanggal ini.
                                                    </article>
                                                )}

                                                {group.items.map((item) => (
                                                    <article
                                                        key={item.id}
                                                        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg md:p-6"
                                                    >
                                                        <div className="grid gap-4 md:grid-cols-[180px,1fr,160px] md:items-center">
                                                            <div>
                                                                <p className="text-lg font-semibold text-slate-900">
                                                                    Pukul {new Intl.DateTimeFormat("id-ID", { hour: "numeric", minute: "2-digit" }).format(new Date(item.start_at))} WIB
                                                                </p>
                                                                <p className="mt-1 text-sm text-slate-500">Durasi {item.duration_minutes} menit</p>
                                                            </div>

                                                            <div>
                                                                {/* Baris Pertama: Nama Kelas dan Detail Level/Kategori */}
                                                                <div className="flex flex-wrap items-baseline gap-2">
                                                                    <h4 className="text-base font-semibold text-slate-900 md:text-lg">
                                                                        {item.pilates_class?.name || "Kelas"}
                                                                    </h4>
                                                                    
                                                                </div>

                                                                {/* Baris Kedua: Trainer (Paragraf Baru) */}
                                                                <div className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                                                                    <IconUser size={14} /> 
                                                                    <span>Trainer: {item.trainer?.name || "Instructor"} | </span>
                                                                    <div className="flex flex-wrap gap-2 text-xs">
                                                                        {/* {item.pilates_class?.difficulty_level && (
                                                                            <span className="rounded-full bg-primary-50 px-3 py-1">
                                                                                {item.pilates_class.difficulty_level}
                                                                            </span>
                                                                        )} */}
                                                                        {item.pilates_class?.class_category?.name && (
                                                                            <span className="rounded-full bg-primary-50 px-3 py-1">
                                                                                {item.pilates_class.class_category.name}
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                </div>
                                                            </div>

                                                            <div className="md:text-right">
                                                                {(() => {
                                                                    const remainingSlots = getRemainingSlots(item);
                                                                    const isFull = remainingSlots <= 0;

                                                                    return (
                                                                        <>
                                                                            <p className={`text-sm font-medium text-right ${isFull ? "text-slate-400" : "text-primary-700"}`}>
                                                                                {remainingSlots} Slot tersisa
                                                                            </p>
                                                                            {isFull ? (
                                                                                <button
                                                                                    type="button"
                                                                                    disabled
                                                                                    aria-disabled="true"
                                                                                    className="mt-2 flex w-full items-center justify-center md:inline-flex md:w-[150px] rounded-full bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white opacity-50 cursor-not-allowed shadow-none whitespace-nowrap"
                                                                                >
                                                                                    Fully Reserved
                                                                                </button>
                                                                            ) : (
                                                                                <Link
                                                                                    href={auth?.user ? route("welcome.schedule-detail", item.id) : route("login", { redirect: route("welcome.schedule-detail", item.id, false) })}
                                                                                    className="mt-2 flex w-full items-center justify-center md:inline-flex md:w-[150px] rounded-full bg-primary-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 whitespace-nowrap"
                                                                                >
                                                                                    Book Now
                                                                                </Link>
                                                                            )}
                                                                        </>
                                                                    );
                                                                })()}
                                                            </div>
                                                        </div>
                                                    </article>
                                                ))}
                                            </div>
                                        </section>
                                    ))}
                                </div>
                            </div>
                        )}
                    </section>
                )}


                {pageKey === "appointment" && (
                    <section className="mx-auto max-w-6xl px-4 pb-16">
                        <div className="grid gap-6 lg:grid-cols-[1.6fr_0.8fr]">
                            <div className="space-y-6">
                                <article className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-2xl bg-primary-50 p-3 text-primary-700"><IconYoga size={22} /></div>
                                        <div>
                                            <h2 className="text-xl font-semibold">1. Tentukan Sesi</h2>
                                            <p className="text-sm text-wellness-muted">Tentukan tipe latihan yang paling sesuai dengan kebutuhan Anda.</p>
                                        </div>
                                    </div>
                                    <div className="mt-5 grid gap-4 md:grid-cols-3">
                                        {appointmentServices.map((service) => {
                                            const isActive = service.id === selectedServiceId;
                                            return (
                                                <button
                                                    key={service.id}
                                                    type="button"
                                                    onClick={() => setSelectedServiceId(service.id)}
                                                    className={`rounded-3xl border p-5 text-left transition ${
                                                        isActive
                                                            ? "border-primary-500 bg-primary-50 shadow-sm"
                                                            : "border-slate-200 bg-white hover:border-primary-200 hover:bg-primary-50/40"
                                                    }`}
                                                >
                                                    <div className="flex items-center justify-between">
                                                        <span className="text-base font-semibold">{service.name}</span>
                                                    </div>

                                                    <p className="mt-3 text-sm text-wellness-muted leading-relaxed">
                                                        {service.description}
                                                    </p>

                                                    {isActive && (
                                                        <div className="mt-4 flex justify-end">
                                                            <div className="h-2 w-2 rounded-full bg-primary-500 shadow-[0_0_8px_rgba(var(--primary-500),0.6)]" />
                                                        </div>
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </article>

                                <article className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="grid gap-8 lg:grid-cols-2">
                                        
                                        {/* ================= KOLOM KIRI: KATEGORI KELAS ================= */}
                                        <div>
                                            <div className="flex items-center gap-3">
                                                <div className="rounded-2xl bg-primary-50 p-3 text-primary-700">
                                                    <IconYoga size={22} />
                                                </div>
                                                <div>
                                                    <h2 className="text-xl font-semibold">2. Pilih Kelas</h2>
                                                    <p className="text-sm text-wellness-muted">Temukan ritme yang sesuai dengan tujuan kebutuhan Anda hari ini</p>
                                                </div>
                                            </div>

                                            <div className="mt-5 grid gap-3">
                                                {appointmentClassOptions.length > 0 ? (
                                                    appointmentClassOptions.map((category) => {
                                                        const isActive = category.id === selectedAppointmentClassId;
                                                        return (
                                                            <button
                                                                key={category.id}
                                                                type="button"
                                                                onClick={() => setSelectedAppointmentClassId(category.id)}
                                                                className={`rounded-2xl border p-4 text-left transition ${
                                                                    isActive 
                                                                    ? "border-primary-500 bg-primary-50 shadow-sm" 
                                                                    : "border-slate-200 bg-white hover:border-primary-200"
                                                                }`}
                                                            >
                                                                <div className="flex items-start justify-between gap-3">
                                                                    <div>
                                                                        <p className="text-sm font-semibold">{category.name}</p>
                                                                        <p className="mt-0.5 text-xs text-wellness-muted line-clamp-1">{category.description}</p>
                                                                    </div>
                                                                    {isActive && <IconCheck size={16} className="text-primary-600" />}
                                                                </div>
                                                            </button>
                                                        );
                                                    })
                                                ) : (
                                                    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center text-sm text-wellness-muted">
                                                        Belum ada kategori tersedia.
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* ================= KOLOM KANAN: TRAINER ================= */}
                                        <div className="border-t pt-8 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                                            <div className="flex items-center gap-3">
                                                <div className="rounded-2xl bg-primary-50 p-3 text-primary-700">
                                                    <IconUser size={22} />
                                                </div>
                                                <div>
                                                    <h2 className="text-xl font-semibold">3. Pilih Trainer</h2>
                                                    <p className="text-sm text-wellness-muted">Temukan pendamping profesional sesuai dengan kebutuhan Anda</p>
                                                </div>
                                            </div>

                                            <div className="mt-5 grid gap-3">
                                                {appointmentTrainerChoices.map((trainer) => {
                                                    const isActive = trainer.id === selectedTrainerId;
                                                    return (
                                                        <button
                                                            key={trainer.id}
                                                            type="button"
                                                            onClick={() => setSelectedTrainerId(trainer.id)}
                                                            className={`rounded-2xl border p-4 text-left transition ${
                                                                isActive 
                                                                ? "border-primary-500 bg-primary-50 shadow-sm" 
                                                                : "border-slate-200 bg-white hover:border-primary-200"
                                                            }`}
                                                        >
                                                            <div className="flex items-start justify-between gap-3">
                                                                <div>
                                                                    <p className="text-sm font-semibold">{trainer.name}</p>
                                                                    <p className="mt-0.5 text-xs text-wellness-muted line-clamp-1">{trainer.expertise}</p>
                                                                </div>
                                                                {isActive && <IconCheck size={16} className="text-primary-600" />}
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                    </div>
                                </article>

                                <article className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-2xl bg-primary-50 p-3 text-primary-700"><IconCalendarMonth size={22} /></div>
                                        <div>
                                            <h2 className="text-xl font-semibold">4. Pilih Tanggal & Jam</h2>
                                            {/* <p className="text-sm text-wellness-muted">Kalender hanya menampilkan slot jam yang trainer-nya tidak sedang bertugas.</p> */}
                                            <p className="text-sm text-wellness-muted">Sesuaikan pengalaman Pilates Anda berdasarkan preferensi dan kenyamanan personal</p>
                                        </div>
                                    </div>
                                    <div className="mt-5 grid gap-6 lg:grid-cols-[3fr_1.1fr]">
                                        <div className="rounded-3xl bg-primary-50/50 p-6 text-slate-700 shadow-xl">
                                    {/* Header Kalender */}
                                    <div className="mb-8 flex items-center justify-between">
                                        <button onClick={handlePrevMonth} className="rounded-full bg-white/5 p-2 hover:bg-white/10 transition">
                                            <IconArrowLeft size={20} />
                                        </button>
                                        <h3 className="text-lg font-bold capitalize">
                                            {new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(currentYear, currentMonth))}
                                        </h3>
                                        <button onClick={handleNextMonth} className="rounded-full bg-white/5 p-2 hover:bg-white/10 transition">
                                            <IconArrowRight size={20} />
                                        </button>
                                    </div>

                                    {/* Header Hari */}
                                    <div className="mb-4 grid grid-cols-7 text-center text-xs font-bold text-slate-700">
                                        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
                                            <div key={i} className="py-2">{day}</div>
                                        ))}
                                    </div>

                                    {/* Grid Tanggal */}
                                    <div className="grid grid-cols-7 gap-y-2 text-center">
                                        {/* Padding untuk hari pertama bulan (opsional, agar posisi hari pas) */}
                                        {Array.from({ length: (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7 }).map((_, i) => (
                                            <div key={`empty-${i}`} />
                                        ))}

                                        {calendarDays.map((date) => {
                                            const dateKey = getDateKey(date);
                                            const isActive = dateKey === selectedAppointmentDate;
                                            const isToday = getDateKey(new Date()) === dateKey;
                                            const isAvailableDate = availableDateKeys.includes(dateKey);

                                            return (
                                                <button
                                                    key={dateKey}
                                                    type="button"
                                                    onClick={() => isAvailableDate && setSelectedAppointmentDate(dateKey)}
                                                    disabled={!isAvailableDate}
                                                    className={`relative flex h-10 w-full items-center justify-center text-sm transition-all
                                                        ${isActive 
                                                            ? "font-bold text-primary-400 after:absolute after:bottom-1 after:h-1 after:w-1 after:rounded-full after:bg-primary-500" 
                                                            : isAvailableDate
                                                                ? "text-slate-700 hover:text-primary-500 hover:bg-primary-50/5 rounded-lg"
                                                                : "cursor-not-allowed text-slate-300"
                                                        }
                                                        ${isToday && !isActive ? "text-slate-700 font-bold" : ""}
                                                    `}
                                                >
                                                    {date.getDate()}
                                                </button>
                                            );
                                        })}
                                    </div>
                                
                                {/* APPOINTMENT JAM */}
                                </div>
                                        <div className="mt-0 rounded-3xl border border-primary-100 bg-white p-4 shadow-sm">
                                            <p className="text-sm font-medium text-slate-700">Jam tersedia</p>
                                            {/* grid-cols-2 memastikan 2 kolom di mobile, sm:grid-cols-3/4 untuk layar besar */}
                                            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-2">
                                                {availableAppointmentHours.length > 0 ? (
                                                    availableAppointmentHours.map((hour) => {
                                                        const isActive = hour === selectedAppointmentTime;
                                                        return (
                                                            <button
                                                                key={hour}
                                                                type="button"
                                                                onClick={() => setSelectedAppointmentTime(hour)}
                                                                className={`rounded-2xl border px-3 py-3.5 text-sm font-semibold transition-all ${
                                                                    isActive
                                                                        ? "border-primary-500 bg-primary-600 text-white shadow-md"
                                                                        : "border-slate-200 bg-white text-slate-700 hover:border-primary-200 hover:bg-primary-50"
                                                                }`}
                                                            >
                                                                {hour}
                                                            </button>
                                                        );
                                                    })
                                                ) : (
                                                    <div className="col-span-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-wellness-muted">
                                                        Tidak ada jam tersedia.
                                                    </div>
                                                )}
                                            </div>

                                            {/* <div className="mt-5 rounded-2xl border border-primary-100 bg-primary-50/60 p-4 text-sm text-wellness-muted">
                                                <p className="font-medium text-wellness-text">Informasi ketersediaan</p>
                                                <p className="mt-2">Sistem menyaring jam yang bentrok dengan jadwal trainer aktif sehingga Anda hanya melihat waktu yang masih bisa dipesan.</p>
                                            </div> */}
                                        </div>
                                    </div>
                                </article>
                            </div>

                            <aside className="space-y-5">
                                <article className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm">
                                    <h3 className="text-lg font-semibold">Ketentuan Pembatalan</h3>
                                    <div className="mt-3 rounded-3xl border border-primary-100 p-4">
                                            {/* <p className="text-sm font-semibold text-wellness-text">Metode pembayaran</p> */}
                                            <ul className="space-y-2 text-sm text-wellness-muted">
                                                <li className="flex items-start gap-2 text-justify"><IconCheck size={16} className="mt-0.5 text-primary-600" /> Demi kenyamanan bersama, kami sangat menghargai kerja sama Anda untuk tidak melakukan pembatalan mendadak agar jadwal kelas tetap berjalan efektif.</li>
                                                <li className="flex items-start gap-2 text-justify"><IconCheck size={16} className="mt-0.5 text-primary-600" /> Catatan: Pengembalian credits/saldo hanya berlaku untuk pembatalan yang dilakukan maksimal 24 jam sebelum sesi dimulai. Pembatalan setelah melewati batas waktu tersebut akan dianggap hangus.</li>
                                            </ul>
                                        </div>
                                </article>

                                <article className="rounded-3xl border border-primary-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-2xl bg-primary-50 p-3 text-primary-700"><IconCreditCard size={22} /></div>
                                        <div>
                                            <h2 className="text-xl font-semibold">5. Konfirmasi & Checkout</h2>
                                            <p className="text-sm text-wellness-muted">Ringkasan appointment Anda sebelum melanjutkan pembayaran.</p>
                                        </div>
                                    </div>

                                    <div className="mt-5 space-y-4 rounded-3xl bg-primary-50/60 p-5">
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Sesi</p>
                                            <p className="text-base font-semibold text-wellness-text">{selectedService?.name || "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Kelas</p>
                                            <p className="text-base font-semibold text-wellness-text">{selectedAppointmentSlot?.pilates_class_name || appointmentClassOptions.find((category) => category.id === selectedAppointmentClassId)?.name || "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Trainer</p>
                                            <p className="text-base font-semibold text-wellness-text">{selectedAppointmentTrainer?.name || "-"}</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Jadwal</p>
                                            <p className="text-base font-semibold text-wellness-text">{selectedAppointmentDateLabel}{selectedAppointmentTime ? ` • ${selectedAppointmentTime}` : ""} WIB</p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Harga</p>
                                            <p className="text-lg font-bold text-primary-700">
                                                {canShowAppointmentPrice ? (
                                                    selectedAppointmentPaymentType === "credit" ? (
                                                        /* Tampilan jika bayar pakai Credit */
                                                        `${selectedAppointmentSessionOption?.price_credit || 0} Credits`
                                                    ) : (
                                                        /* Tampilan jika bayar pakai Rupiah (Drop-in) */
                                                        formatRupiah(appointmentDropInPrice)
                                                    )
                                                ) : (
                                                    "-"
                                                )}
                                                {canShowAppointmentPrice && appointmentDurationMinutes > 0 ? ` • ${appointmentDurationMinutes} menit` : ""}
                                            </p>
                                        </div>
                                        {/* <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Metode pembayaran</p>
                                            <p className="text-base font-semibold text-wellness-text">{appointmentSummaryPaymentLabel}</p>
                                        </div> */}
                                    </div>

                                    <div className="mt-6 space-y-3">
                                        <div className="rounded-2xl border border-primary-100 p-4">
                                            <p className="text-sm font-semibold text-wellness-text">Metode Pembayaran</p>
                                            {!canShowAppointmentPrice ? (
                                                <p className="mt-2 text-sm text-wellness-muted">Pilih kelas, trainer, dan jam terlebih dahulu untuk melakukan pembayaran.</p>
                                            ) : (
                                                <div className="mt-3 space-y-3">
                                                    {appointmentPaymentConfig.canUseCredit && (
                                                        <>
                                                            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                                                                <input
                                                                    type="radio"
                                                                    checked={selectedAppointmentPaymentType === "credit"}
                                                                    onChange={() => setSelectedAppointmentPaymentType("credit")}
                                                                />
                                                                <div>
                                                                    <p className="text-sm font-semibold text-wellness-text">Credit</p>
                                                                    <p className="text-xs text-wellness-muted">Gunakan membership aktif untuk pembayaran sesi.</p>
                                                                </div>
                                                            </label>
                                                            {selectedAppointmentPaymentType === "credit" && (
                                                                <div className="rounded-xl border border-primary-100 bg-primary-50/60 p-3">
                                                                    <p className="text-xs font-medium text-primary-700">Pilih Membership</p>
                                                                    {hasMembershipCreditForSelection ? (
                                                                        <div className="mt-2 space-y-2">
                                                                            <select
                                                                                value={selectedAppointmentMembershipId}
                                                                                onChange={(event) => setSelectedAppointmentMembershipId(event.target.value)}
                                                                                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700"
                                                                            >
                                                                                {membershipOptionsForSelectedClass.map((membership) => (
                                                                                    <option key={membership.id} value={membership.id}>
                                                                                        {membership.planName} • sisa {membership.creditsRemaining} credits 
                                                                                    </option>
                                                                                ))}
                                                                            </select>
                                                                            
                                                                            {selectedMembershipOption?.expiresAt && (
                                                                                <p className="text-xs text-wellness-muted">
                                                                                    Membership aktif hingga {selectedMembershipOption.expiresAt}.
                                                                                </p>
                                                                            )}
                                                                            <p className="text-center text-xs text-wellness-muted">
                                                                                Biaya {appointmentCreditCost > 0 ? appointmentCreditCost : "-"} credits / sesi
                                                                            </p>
                                                                            {appointmentCreditCost > 0 && selectedMembershipOption && !hasEnoughCreditForSession && (
                                                                                <p className="text-xs font-medium text-rose-600">
                                                                                    Credit membership tidak cukup untuk sesi ini.
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                    ) : (
                                                                        <Link href={route("welcome.page", "pricing")} className="mt-2 inline-flex items-center text-sm font-semibold text-primary-700 hover:text-primary-800">
                                                                            Lihat paket membership
                                                                        </Link>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}

                                                    {appointmentPaymentConfig.canUseDropIn && (
                                                        <>
                                                            <label className="flex items-start gap-3 rounded-xl border border-slate-200 p-3">
                                                                <input
                                                                    type="radio"
                                                                    checked={selectedAppointmentPaymentType === "drop_in"}
                                                                    onChange={() => setSelectedAppointmentPaymentType("drop_in")}
                                                                />
                                                                <div>
                                                                    <p className="text-sm font-semibold text-wellness-text">Drop-in</p>
                                                                    <p className="text-xs text-wellness-muted">Bayar per sesi sesuai slot yang dipilih.</p>
                                                                </div>
                                                            </label>
                                                            {selectedAppointmentPaymentType === "drop_in" && (
                                                                <div>
                                                                    <label className="mb-2 block text-xs font-medium uppercase tracking-[0.12em] text-slate-500">Pilih metode pembayaran</label>
                                                                    <select
                                                                        value={selectedAppointmentPaymentGateway}
                                                                        onChange={(event) => setSelectedAppointmentPaymentGateway(event.target.value)}
                                                                        className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700"
                                                                    >
                                                                        {paymentGateways.length > 0 ? (
                                                                            paymentGateways.map((gateway) => (
                                                                                <option key={gateway.value} value={gateway.value}>
                                                                                    {gateway.label || gateway.name || gateway.value}
                                                                                </option>
                                                                            ))
                                                                        ) : (
                                                                            <option value="">Drop-in</option>
                                                                        )}
                                                                    </select>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {showCashierOnlyNotice && (
                                            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-800">
                                                Pembayaran booking menggunakan metode DEBIT & CREDIT CARD hanya bisa dilakukan saat berada di kasir.
                                            </div>
                                        )}

                                        {showQrisNotice && (
                                            <div className="rounded-2xl border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-800">
                                                Pembayaran QRIS belum tersedia.
                                            </div>
                                        )}

                                        <button
                                            type="button"
                                            onClick={submitAppointmentCheckout}
                                            disabled={
                                                showCashierOnlyNotice ||
                                                showQrisNotice ||
                                                !canShowAppointmentPrice ||
                                                (selectedAppointmentPaymentType === "credit" && (!hasMembershipCreditForSelection || !hasEnoughCreditForSession))
                                            }
                                            className="inline-flex w-full items-center justify-center rounded-full bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 disabled:cursor-not-allowed disabled:bg-slate-400 disabled:hover:bg-slate-400"
                                        >
                                            {selectedAppointmentPaymentType === "drop_in" ? "Selesaikan Pembayaran" : "Selesaikan Pembayaran"}
                                        </button>

                                        {!auth?.user && (
                                            <p className="text-sm text-wellness-muted">Login diperlukan untuk menyelesaikan pembayaran appointment.</p>
                                        )}
                                    </div>
                                </article>

                                
                            </aside>
                        </div>
                    </section>
                )}

                {pageKey === "pricing" && (
                    <section className="mx-auto grid max-w-6xl gap-6 px-4 pb-16 md:grid-cols-2 lg:grid-cols-3">
                        {memberships.length === 0 && (
                            <p className="text-wellness-muted">Belum ada data membership.</p>
                        )}
                        {memberships.map((membership) => (
                        /* h-full memastikan semua kartu sama tinggi */
                        <article 
                            key={membership.id} 
                            className="flex flex-col h-full rounded-3xl border border-primary-100 bg-white p-6 shadow-sm justify-between"
                        >
                            {/* Bagian Atas: Header, Judul & Harga */}
                            <div className="flex-none">
                                <div className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3 py-1 text-xs font-medium text-primary-700">
                                    <IconSparkles size={14} /> Membership
                                </div>
                                
                                {/* KUNCI 1: Mengunci tinggi judul (min-h-[56px]) agar kartu 1 baris & 2 baris tetap sejajar */}
                                <div className="min-h-[56px] flex items-center mt-1">
                                    <h3 className="text-xl font-semibold leading-tight text-[#2b2b2b]">{membership.name}</h3>
                                </div>
                                
                                <p className="text-3xl font-bold text-primary-600">
                                    {formatRupiah(membership.price)}
                                </p>
                                
                                <div className="mt-3 space-y-2 text-sm text-wellness-muted border-b border-slate-100 pb-4">
                                    <div className="flex items-center gap-2">
                                        <IconStar size={16} /> <span>{membership.credits} credits class</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <IconClock size={16} /> <span>Berlaku {membership.valid_days || "-"} hari</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <IconCurrencyDollar size={16} /> <span>Benefit Terbaik Setiap Sesi</span>
                                    </div>
                                </div>
                            </div>

                            {/* Bagian Tengah: Deskripsi & List Kelas */}
                            <div className="flex-1 flex flex-col pt-3 justify-between">
                                {/* KUNCI 2: Mengunci tinggi deskripsi agar pembatas di bawahnya tidak naik turun */}
                                <div className="min-h-[72px] flex items-start">
                                    <p className="text-sm text-wellness-muted whitespace-pre-line leading-relaxed">
                                        {membership.description || "Paket membership untuk latihan konsisten."}
                                    </p>
                                </div>

                                {/* Bagian Daftar Kelas */}
                                <div className="pt-4 border-t border-slate-200 mt-1">
                                    <p className="text-xs font-semibold text-[#2b2b2b] uppercase tracking-wider">
                                        Daftar kelas yang bisa dipesan:
                                    </p>
                                    
                                    {/* KUNCI 3: Mengunci tinggi box list agar seragam baik isinya sedikit/banyak */}
                                    <div className="mt-2 max-h-[160px] min-h-[160px] overflow-y-auto pr-2 text-xs text-gray-600 scrollbar-thin">
                                        {membership.classes && membership.classes.length > 0 ? (
                        <ul className="list-disc list-inside space-y-1.5">
                            {/* Kita buat duplikat array dulu dengan [...array] lalu di-sort berdasarkan properti 'name' */}
                            {[...membership.classes]
                                .sort((a, b) => a.name.localeCompare(b.name))
                                .map((c) => (
                                    <li key={c.id} className="leading-tight text-gray-600 transition-colors">
                                        <Link href={route("welcome.class-detail", c.id)} className="hover:text-primary-600 hover:underline">
                                            {c.name}
                                        </Link>
                                    </li>
                                ))
                            }
                        </ul>
                    ) : (
                        <p className="text-gray-400 italic">-</p>
                    )}
                                    </div>
                                </div>
                            </div>

                            {/* Bagian Bawah: Tombol */}
                            <div className="mt-6 flex-none">
                                <Link
                                    href={auth?.user ? route("welcome.membership-detail", membership.id) : route("login", { redirect: route("welcome.membership-detail", membership.id, false) })}
                                    className="inline-flex w-full items-center justify-center rounded-full bg-primary-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-primary-700 shadow-md"
                                >
                                    Buy Now
                                </Link>
                            </div>
                        </article>
                    ))}
                    </section>
                )}

                {pageKey === "appointment" && showAppointmentConfirmModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
                        <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
                            <h2 className="text-xl font-bold text-primary-700">Selesaikan Pembayaran</h2>
                            <p className="mt-3 text-sm text-slate-700">
                                Metode pembayaran dipilih:{" "}
                                <span className="font-semibold">{appointmentSummaryPaymentLabel}</span>.
                            </p>
                            <p className="mt-2 text-sm text-slate-700">
                                Sesi: <span className="font-semibold">{selectedService?.name || "-"}</span>.
                            </p>
                            <p className="mt-2 text-sm text-slate-700">
                                Trainer: <span className="font-semibold">{selectedAppointmentTrainer?.name || "-"}</span>.
                            </p>
                            <p className="mt-2 text-sm text-slate-700">
                                Jadwal: <span className="font-semibold">{selectedAppointmentDateLabel}{selectedAppointmentTime ? ` • ${selectedAppointmentTime}` : ""} WIB</span>.
                            </p>
                            <div className="mt-6 flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAppointmentConfirmModal(false)}
                                    className="rounded-full border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={processAppointmentCheckout}
                                    className="rounded-full bg-primary-600 px-5 py-2 text-sm font-semibold text-white"
                                >
                                    Konfirmasi Pembayaran
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {pageKey === "appointment" && isAppointmentQuestionnaireOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm">
                        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
                            <div className="p-8 pb-4">
                                <h2 className="text-2xl font-bold">Lengkapi Profil Latihan</h2>
                                <p className="mt-2 text-sm text-slate-500">Informasi ini membantu kami menyesuaikan sesi dengan kondisi Anda.</p>
                            </div>

                            <form onSubmit={submitAppointmentQuestionnaire} className="flex flex-1 flex-col overflow-hidden">
                                <div className="custom-scrollbar flex-1 space-y-5 overflow-y-auto px-8 py-2">
                                    {appointmentQuestionnaireQuestions.map((question, index) => (
                                        <div key={question.id} className="space-y-2">
                                            <label className="text-sm font-semibold text-slate-700">
                                                {index + 1}. {question.question_text} {question.is_required && <span className="text-red-500">*</span>}
                                            </label>

                                            {question.input_type === "text" && (
                                                <textarea
                                                    required={question.is_required}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 p-3 text-sm focus:ring-primary-500"
                                                    value={appointmentQuestionnaireData.answers[question.id] || ""}
                                                    onChange={(e) => setAppointmentQuestionnaireData("answers", { ...appointmentQuestionnaireData.answers, [question.id]: e.target.value })}
                                                />
                                            )}

                                            {question.input_type === "number" && (
                                                <input
                                                    type="number"
                                                    required={question.is_required}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 p-3 text-sm focus:ring-primary-500"
                                                    value={appointmentQuestionnaireData.answers[question.id] || ""}
                                                    onChange={(e) => setAppointmentQuestionnaireData("answers", { ...appointmentQuestionnaireData.answers, [question.id]: e.target.value })}
                                                />
                                            )}

                                            {question.input_type === "multiple_choice" && (
                                                <select
                                                    required={question.is_required}
                                                    className="w-full rounded-xl border-slate-200 bg-slate-50 p-3 text-sm"
                                                    value={appointmentQuestionnaireData.answers[question.id] || ""}
                                                    onChange={(e) => setAppointmentQuestionnaireData("answers", { ...appointmentQuestionnaireData.answers, [question.id]: e.target.value })}
                                                >
                                                    <option value="">Pilih jawaban...</option>
                                                    {question.options?.map((opt, i) => (
                                                        <option key={`${question.id}-opt-${i}`} value={opt}>{opt}</option>
                                                    ))}
                                                </select>
                                            )}

                                            {question.input_type === "checkbox" && (
                                                <div className="grid grid-cols-2 gap-2">
                                                    {question.options?.map((opt, i) => (
                                                        <label key={`${question.id}-chk-${i}`} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-100 p-3 text-sm hover:bg-slate-50">
                                                            <input
                                                                type="checkbox"
                                                                checked={(appointmentQuestionnaireData.answers[question.id] || []).includes(opt)}
                                                                onChange={(e) => onAppointmentQuestionnaireCheckboxChange(question.id, opt, e.target.checked)}
                                                                className="rounded text-primary-600"
                                                            />
                                                            {opt}
                                                        </label>
                                                    ))}
                                                </div>
                                            )}
                                            {errors[`answers.${question.id}`] && <p className="text-xs text-red-500">{errors[`answers.${question.id}`]}</p>}
                                        </div>
                                    ))}
                                </div>

                                <div className="flex gap-3 border-t border-slate-100 p-8 pt-4">
                                    <button
                                        type="button"
                                        onClick={() => setIsAppointmentQuestionnaireOpen(false)}
                                        className="flex-1 rounded-full py-3 font-semibold text-slate-500 transition hover:bg-slate-50"
                                    >
                                        Nanti saja
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={processingAppointmentQuestionnaire}
                                        className="flex-[2] rounded-full bg-primary-600 py-3 font-bold text-white shadow-lg shadow-primary-100 transition hover:bg-primary-700 disabled:opacity-50"
                                    >
                                        {processingAppointmentQuestionnaire ? "Memproses..." : "Simpan data"}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                {pageKey === "contact" && (
                    <section className="mx-auto max-w-6xl px-4 pb-16">
                        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                            <div className="space-y-6">
                                <article className="overflow-hidden rounded-[32px] border border-primary-100 bg-white shadow-[0_30px_80px_-40px_rgba(15,23,42,0.45)]">
                                    <div className="rounded-3xl border border-primary-100 bg-white p-8 shadow-sm">
                                        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.18),transparent_35%),radial-gradient(circle_at_bottom_left,rgba(255,255,255,0.12),transparent_30%)]" />
                                        <div className="relative">
                                            <p className="text-sm uppercase tracking-[0.28em] text-primary-600 font-semibold">Contact Experience</p>
                                            <h2 className="mt-4 text-3xl font-semibold md:text-4xl">Direct Assistances</h2>
                                            <p className="mt-4 max-w-2xl text-sm leading-relaxed  md:text-base">Hubungi Concierge kami untuk bantuan personal. Mulai dari konsultasi kelas, jadwal instruktur, hingga detail keanggotaan, kami hadir untuk memastikan pengalaman latihan terbaik Anda. </p>
                                            <div className="mt-6 flex flex-wrap gap-3">
                                                {/* <a
                                                    href={`${route("welcome")}#faq`}
                                                    className="inline-flex items-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-900 transition hover:bg-primary-50"
                                                >
                                                    Lihat FAQ di Welcome
                                                </a> */}
                                                {/* <a
                                                    href={contactInfo.whatsappUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                                                >
                                                    <IconBrandWhatsapp size={18} /> Hubungi Kami
                                                </a> */}
                                                <a
                                                    href={contactInfo.whatsappUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95"
                                                >
                                                    <IconBrandWhatsapp size={20} /> Hubungi Kami
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                </article>

                                {/* <article className="rounded-[32px] border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-primary-600">FAQ</p>
                                            <h2 className="mt-2 text-2xl font-semibold text-slate-900">Hal yang sering ditanyakan</h2>
                                        </div>
                                        <a
                                            href={`${route("welcome")}#faq`}
                                            className="inline-flex items-center rounded-full border border-primary-200 px-4 py-2 text-sm font-medium text-primary-700 transition hover:bg-primary-50"
                                        >
                                            Ke FAQ Welcome
                                        </a>
                                    </div>
                                    <div className="mt-6 space-y-4">
                                        {contactFaqs.map((item) => (
                                            <details key={item.question} className="group rounded-3xl border border-slate-200 bg-slate-50/70 p-5 open:border-primary-200 open:bg-primary-50/60">
                                                <summary className="cursor-pointer list-none text-base font-semibold text-slate-900">
                                                    {item.question}
                                                </summary>
                                                <p className="mt-3 text-sm leading-relaxed text-wellness-muted">{item.answer}</p>
                                            </details>
                                        ))}
                                    </div>
                                </article> */}

                                <article className="rounded-[32px] border border-primary-100 bg-white p-6 shadow-sm">
                                    <div className="mb-5 flex items-center justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary-600">Visit the studio</p>
                                            <h3 className="mt-2 text-xl font-semibold text-wellness-text">Our tranquil location</h3>
                                        </div>
                                        <div className="rounded-2xl bg-wellness-beige p-3 text-primary-600">
                                            <IconMapPin size={20} />
                                        </div>
                                        {/* <div className="hidden rounded-full border border-primary-100 bg-primary-50 px-4 py-2 text-sm text-primary-700 md:inline-flex">Easy access navigation</div> */}
                                    </div>
                                    <div className="">
                                        <div className="">
                                            <iframe
                                                title={(usePage().props.landingPageSetting?.studio_name || "ORO Pilates Studio") + " Location"}
                                                src={contactInfo.mapsEmbedUrl}
                                                className="h-[360px] w-full rounded-[20px] border-0 grayscale-[0.15] contrast-125 saturate-[0.9]"
                                                loading="lazy"
                                                referrerPolicy="no-referrer-when-downgrade"
                                                allowFullScreen
                                            />
                                        </div>
                                    </div>
                                </article>
                            </div>

                            <aside className="space-y-6">
                                <article className="rounded-[32px] border border-primary-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
                                    
                                    <p className="text-sm font-semibold uppercase tracking-[0.24em] text-primary-600">Business Information</p>
                                    <div className="mt-4 rounded-[18px] border border-primary-100 bg-primary-50/60 p-5">
                                         
                                        <div className=" space-y-4 text-sm text-slate-700">
                                            <div className="flex items-start gap-3">
                                                <div className="rounded-2xl bg-white p-2.5 text-primary-700 shadow-sm"><IconMail size={18} /></div>
                                                <div>
                                                    <p className="font-semibold text-slate-900">Email</p>
                                                    <a href={`mailto:${contactInfo.email}`} className="text-wellness-muted transition hover:text-primary-700">{contactInfo.email}</a>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <div className="rounded-2xl bg-white p-2.5 text-primary-700 shadow-sm"><IconMapPin size={18} /></div>
                                                <div>
                                                    <p className="font-semibold text-slate-900">Lokasi</p>
                                                    <p className="text-wellness-muted">{contactInfo.address}</p>
                                                </div>
                                            </div>
                                            <div className="flex items-start gap-3">
                                                <div className="rounded-2xl bg-white p-2.5 text-primary-700 shadow-sm"><IconClock size={18} /></div>
                                                <div>
                                                    <p className="font-semibold text-slate-900">Jam Operasional</p>
                                                    <p className="text-wellness-muted">{contactInfo.hours}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* <a
                                        href={contactInfo.whatsappUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-5 py-3 text-sm font-semibold text-white transition hover:brightness-95"
                                    >
                                        <IconBrandWhatsapp size={20} /> Hubungi Kami
                                    </a> */}

                                    <p className="mt-8 text-sm font-semibold uppercase tracking-[0.24em] text-primary-600">Connect</p>
                                    <h2 className="mt-2 text-2xl font-semibold text-slate-900">Connect dengan sosial media kami</h2>
                                    <p className="mt-3 text-sm leading-relaxed text-wellness-muted">Ikuti update class, wellness tips, dan promo terbaru melalui Instagram dan TikTok kami.</p>

                                    <div className="mt-6 grid gap-3">
                                        <a href={contactInfo.instagramUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-gradient-to-r from-pink-50 via-white to-orange-50 p-4 transition hover:border-primary-200 hover:shadow-sm">
                                            <div className="rounded-2xl bg-white p-3 text-pink-600 shadow-sm"><IconBrandInstagram size={24} /></div>
                                            <div>
                                                <p className="font-semibold text-slate-900">Instagram</p>
                                                <p className="text-sm text-wellness-muted">Lihat update studio & reels terbaru</p>
                                            </div>
                                        </a>
                                        <a href={contactInfo.tiktokUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-3xl border border-slate-200 bg-gradient-to-r from-slate-100 via-white to-cyan-50 p-4 transition hover:border-primary-200 hover:shadow-sm">
                                            <div className="rounded-2xl bg-white p-3 text-slate-900 shadow-sm"><IconBrandTiktok size={24} /></div>
                                            <div>
                                                <p className="font-semibold text-slate-900">TikTok</p>
                                                <p className="text-sm text-wellness-muted">Temukan video singkat tips gerakan</p>
                                            </div>
                                        </a>
                                    </div>

                                </article>
                            </aside>
                        </div>
                    </section>
                )}

                {pageKey === "trainers" && (
                    <>
                        <section className="grid max-w-6xl gap-8 px-4 mx-auto pb-16 md:grid-cols-2 lg:grid-cols-3">
                            {trainers.length === 0 && (
                                <div className="col-span-full py-12 text-center text-slate-500 bg-slate-50 rounded-3xl border border-slate-100">
                                    Belum ada data trainer.
                                </div>
                            )}
                            
                            {trainers.map((trainer) => (
                                <article key={trainer.id} className="flex flex-col overflow-hidden transition-all duration-300 bg-white border border-slate-100 shadow-sm rounded-3xl hover:shadow-xl hover:-translate-y-1 hover:border-primary-100 group">
                                    
                                    {/* Bagian Image */}
                                    {trainer.photo && (
                                        <div className="relative overflow-hidden h-64">
                                            <img 
                                                src={imageUrl("trainers", trainer.photo)} 
                                                alt={trainer.name} 
                                                className="object-cover w-full h-full transition-transform duration-700 group-hover:scale-105"
                                                onError={(e) => {
                                                    e.target.onerror = null; 
                                                    e.target.src = "https://ui-avatars.com/api/?name=" + trainer.name + "&background=F8FAFC&color=334155&size=512";
                                                }}
                                            />
                                            {/* Gradient Overlay untuk transisi halus dari gambar ke teks */}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent mix-blend-multiply"></div>
                                        </div>
                                    )}

                                    <div className="flex flex-col flex-1 p-6 space-y-4">
                                        {/* Header Info */}
                                        <div>
                                            <div className="flex items-center gap-2 mb-2">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full bg-primary-50 text-primary-700">
                                                    <IconYoga size={14} /> {trainer.expertise || "Spesialisasi Kosong"}
                                                </span>
                                            </div>
                                            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                                <IconUser size={18} className="text-slate-400" /> {trainer.name}
                                            </h3>
                                        </div>

                                        {/* Biodata Singkat (Dipotong max 2 baris) */}
                                        <div className="flex-1">
                                            <p className="text-sm leading-relaxed text-slate-500 line-clamp-2">
                                                {trainer.biodata || "Biodata trainer belum diisi."}
                                            </p>
                                        </div>

                                        {/* Tombol Buka Popup */}
                                        <button 
                                            onClick={() => setSelectedTrainer(trainer)}
                                            className="inline-flex items-center justify-center w-full px-4 py-2.5 text-sm font-semibold transition-colors border rounded-xl text-primary-600 border-primary-200 bg-primary-50/50 hover:bg-primary-100 hover:border-primary-300 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-1"
                                        >
                                            Lihat Profil Lengkap
                                        </button>
                                    </div>
                                </article>
                            ))}
                        </section>

                        {/* --- KOMPONEN POPUP MODAL --- */}
                        {selectedTrainer && (
                            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
                                {/* Backdrop Hitam Transparan & Blur */}
                                <div 
                                    className="absolute inset-0 transition-opacity bg-slate-900/40 backdrop-blur-sm"
                                    onClick={() => setSelectedTrainer(null)} // Tutup jika area luar diklik
                                ></div>

                                {/* Kotak Modal Utama */}
                                <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white shadow-2xl rounded-3xl ring-1 ring-slate-900/5 animate-in fade-in zoom-in-95 duration-200 custom-scrollbar">
                                    
                                    {/* Tombol Close (X) */}
                                    <button 
                                        onClick={() => setSelectedTrainer(null)}
                                        className="absolute flex items-center justify-center w-8 h-8 transition-colors bg-white border border-slate-200 rounded-full top-4 right-4 text-slate-400 hover:text-slate-600 hover:bg-slate-50 shadow-sm"
                                    >
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
                                    </button>

                                    <div className="p-6 sm:p-8 space-y-8">
                                        {/* Header Modal */}
                                        <div className="flex items-start gap-5">
                                            {selectedTrainer.photo ? (
                                                <img 
                                                    src={imageUrl("trainers", selectedTrainer.photo)} 
                                                    alt={selectedTrainer.name} 
                                                    className="object-cover w-20 h-20 border-2 border-white shadow-md rounded-2xl bg-slate-100"
                                                    onError={(e) => { e.target.src = "https://ui-avatars.com/api/?name=" + selectedTrainer.name; }}
                                                />
                                            ) : (
                                                <div className="flex items-center justify-center w-20 h-20 rounded-2xl bg-slate-100 text-slate-400">
                                                    <IconUser size={32} />
                                                </div>
                                            )}
                                            <div>
                                                <h2 className="text-2xl font-bold text-slate-900">{selectedTrainer.name}</h2>
                                                <p className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 text-sm font-medium rounded-full bg-primary-50 text-primary-700">
                                                    <IconYoga size={16} /> {selectedTrainer.expertise || "Spesialisasi Kosong"}
                                                </p>
                                            </div>
                                        </div>

                                        {/* Konten Modal */}
                                        <div className="space-y-6">
                                            <div>
                                                <h4 className="text-sm font-bold tracking-wider text-slate-900 uppercase">Keahlian</h4>
                                                <p className="mt-2 text-sm leading-relaxed text-slate-600 whitespace-pre-line ">
                                                    {selectedTrainer.biodata || "Biodata trainer belum diisi."}
                                                </p>
                                            </div>

                                            <div className="grid gap-6 pt-6 border-t border-slate-100 sm:grid-cols-2">
                                                <div className="p-5 border bg-slate-50/50 border-slate-100 rounded-2xl">
                                                    <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                                        <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"></path></svg>
                                                        Workshop
                                                    </h4>
                                                    <p className="mt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                                                        {selectedTrainer.workshop || "Belum ada riwayat workshop."}
                                                    </p>
                                                </div>

                                                <div className="p-5 border bg-slate-50/50 border-slate-100 rounded-2xl">
                                                    <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                                                        <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"></path></svg>
                                                        Courses
                                                    </h4>
                                                    <p className="mt-3 text-sm leading-relaxed text-slate-600 whitespace-pre-line">
                                                        {selectedTrainer.courses || "Belum ada riwayat courses."}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
