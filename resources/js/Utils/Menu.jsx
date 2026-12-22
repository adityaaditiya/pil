import { usePage } from "@inertiajs/react";
import {
    IconBooks,
    IconBox,
    IconCategory,
    IconCalendarEvent,
    IconCalendarClock,
    IconChartArrowsVertical,
    IconChartBarPopular,
    IconBuildingStore,
    IconChartInfographic,
    IconCirclePlus,
    IconClockHour6,
    IconCreditCard,
    IconClipboardText,
    IconPhoto,
    IconFileCertificate,
    IconFileDescription,
    IconFolder,
    IconHome2,
    IconLayout2,
    IconReceipt,
    IconSchool,
    IconShoppingCart,
    IconTable,
    IconWallet,
    IconUserBolt,
    IconUserShield,
    IconUserSquare,
    IconUserCircle,
    IconUsers,
    IconUsersPlus,
    IconBadge,
    IconYoga,
    IconExchange,
    IconCalendarPlus,
    IconHeartbeat,
    IconLogout,
} from "@tabler/icons-react";
import hasAnyPermission from "./Permission";
import React from "react";

function Menu() {
    // define use page
    const { url, props } = usePage();
    const userRoles = props?.auth?.roles || [];
    const isCustomerOrTrainer = userRoles.includes("customer") || userRoles.includes("trainer");

    if (isCustomerOrTrainer) {
        return [
            {
                title: "Transaksi",
                details: [
                    {
                        title: "Transaksi Saya",
                        href: route("transactions.my"),
                        active: url === "/dashboard/transactions/my",
                        icon: <IconReceipt size={20} strokeWidth={1.5} />,
                        permissions: true,
                    },
                ],
            },
            {
                title: "Membership",
                details: [
                    {
                        title: "My Memberships",
                        href: route("memberships.my"),
                        active: url === "/dashboard/memberships/my",
                        icon: <IconFileDescription size={20} strokeWidth={1.5} />,
                        permissions: true,
                    },
                ],
            },
            {
                title: "Pengaturan",
                details: [
                    {
                        title: "Logout",
                        href: route("logout"),
                        method: "post",
                        as: "button",
                        icon: <IconLogout size={20} strokeWidth={1.5} />,
                        permissions: true,
                    },
                ],
            },
        ];
    }

    // define menu navigations
    const menuNavigation = [
        {
            title: "Overview",
            details: [
                {
                    title: "Dashboard",
                    href: route("dashboard"),
                    active: url === "/dashboard" ? true : false, // Update comparison here
                    icon: <IconLayout2 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["dashboard-access"]),
                },
            ],
        },
        {
            title: "Data Management",
            details: [
                {
                    title: "Pelanggan",
                    href: route("customers.index"),
                    active: url === "/dashboard/customers" ? true : false, // Update comparison here
                    icon: <IconUsersPlus size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["customers-access"]),
                },
                {
                    title: "Trainer",
                    href: route("trainers.index"),
                    active: url.startsWith("/dashboard/trainers"),
                    icon: <IconUserSquare size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["trainers-access"]),
                },
                {
                    title: "Kelola Kuesioner",
                    href: route("questions.index"),
                    active: url.startsWith("/dashboard/questions"),
                    icon: <IconClipboardText size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["questions-access"]),
                },
                {
                    title: "Data Produk ",
                    icon: <IconBox size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["products-access"]),
                    subdetails: [
                        {
                    title: "Kategori Produk",
                    href: route("categories.index"),
                    active: url === "/dashboard/categories" ? true : false, // Update comparison here
                    icon: <IconFolder size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["categories-access"]),
                        },
                        {
                    title: "Produk",
                    href: route("products.index"),
                    active: url === "/dashboard/products" ? true : false, // Update comparison here
                    icon: <IconBox size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["products-access"]),
                        },
                    ],
                },
                // {
                //     title: "Kategori Produk",
                //     href: route("categories.index"),
                //     active: url === "/dashboard/categories" ? true : false, // Update comparison here
                //     icon: <IconFolder size={20} strokeWidth={1.5} />,
                //     permissions: hasAnyPermission(["categories-access"]),
                // },
                // {
                //     title: "Produk",
                //     href: route("products.index"),
                //     active: url === "/dashboard/products" ? true : false, // Update comparison here
                //     icon: <IconBox size={20} strokeWidth={1.5} />,
                //     permissions: hasAnyPermission(["products-access"]),
                // },
                {
                    title: "Data Classes",
                    icon: <IconYoga size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["class-categories-access", "classes-access"]),
                    subdetails: [
                        {
                    title: "Kategori Kelas",
                    href: route("class-categories.index"),
                    active: url.startsWith("/dashboard/class-categories"),
                    icon: <IconCategory size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["class-categories-access"]),
                        },
                        {
                    title: "Classes",
                    href: route("classes.index"),
                    active: url.startsWith("/dashboard/classes"),
                    icon: <IconYoga size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["classes-access"]),
                        },
                    ],
                },
                
                {
                    title: "Sesi Appointment",
                    href: route("appointment-sessions.index"),
                    active: url.startsWith("/dashboard/appointment-sessions"),
                    icon: <IconCalendarClock size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["appointment-sessions-access"]),
                },
                {
                    title: "Membership Plans",
                    href: route("membership-plans.index"),
                    active: url.startsWith("/dashboard/membership-plans"),
                    icon: <IconBadge size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["membership-plans-access"]),
                },
            ],
        },
        {
            title: "Pilates Studio Control",
            details: [
                {
                    title: "Kelola Menu Studio",
                    href: route("studio-pages.index"),
                    active: url.startsWith("/dashboard/studio-pages"),
                    icon: <IconHome2 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["studio-pages-access"]),
                },
                // {
                //     title: "Classes",
                //     href: route("classes.index"),
                //     active: url.startsWith("/dashboard/classes"),
                //     icon: <IconYoga size={20} strokeWidth={1.5} />,
                //     permissions: hasAnyPermission(["dashboard-access"]),
                // },
                {
                    title: "Timetable",
                    href: route("timetable.index"),
                    active: url.startsWith("/dashboard/timetable"),
                    icon: <IconCalendarEvent size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["timetable-access"]),
                },
                {
                    title: "Riwayat Booking Schedule",
                    href: route("bookings.history"),
                    active: url === "/dashboard/bookings/history",
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["bookings-history-access"]),
                },
                {
                    title: "Appointment",
                    href: route("appointments.index"),
                    active: url.startsWith("/dashboard/appointments"),
                    icon: <IconCalendarClock size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["appointments-access"]),
                },
                {
                    title: "Riwayat Appointment",
                    href: route("appointments.history"),
                    active: url === "/dashboard/appointments/history",
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["appointments-history-access"]),
                },
            
            ],
        },
        {
            title: "Membership",
            details: [
                {
                    title: "Transaksi Membership",
                    href: route("memberships.plans"),
                    active: url === "/dashboard/memberships/plans",
                    icon: <IconBadge size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["memberships-access"]),
                },
                {
                    title: "Riwayat Membership",
                    href: route("memberships.history"),
                    active: url === "/dashboard/memberships/history",
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["memberships-history-access"]),
                },
                {
                    title: "Transfer Membership",
                    href: route("memberships.transfer.index"),
                    active: url === "/dashboard/memberships/transfer",
                    icon: <IconExchange size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["membership-transfer-access"]),
                },
                {
                    title: "Perpanjang Membership",
                    href: route("memberships.extensions.index"),
                    active: url === "/dashboard/memberships/extensions",
                    icon: <IconCalendarPlus size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["membership-extension-access"]),
                },
                {
                    title: "My Memberships",
                    href: route("memberships.my"),
                    active: url === "/dashboard/memberships/my",
                    icon: <IconFileDescription size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["my-memberships-access"]),
                },
            ],
        },
        {
            title: "Transaksi",
            details: [
                {
                    title: "Transaksi Penjualan Produk",
                    href: route("transactions.index"),
                    active: url === "/dashboard/transactions" ? true : false, // Update comparison here
                    icon: <IconShoppingCart size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["transactions-access"]),
                },
                {
                    title: "Riwayat Transaksi",
                    href: route("transactions.history"),
                    active: url === "/dashboard/transactions/history" ? true : false,
                    icon: <IconClockHour6 size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["transactions-access"]),
                },
                {
                    title: "Uang Kas",
                    icon: <IconWallet size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["transactions-access"]),
                    subdetails: [
                        {
                    title: "Tambah Uang Kas",
                    href: route("transactions.cash.in"),
                    active: url === "/dashboard/transactions/cash/tambah" ? true : false,
                    icon: <IconWallet size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["transactions-access"]),
                },
                {
                    title: "Ambil Uang Kas",
                    href: route("transactions.cash.out"),
                    active: url === "/dashboard/transactions/cash/ambil" ? true : false,
                    icon: <IconWallet size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["transactions-access"]),
                },
                    ],
                },
                {
                    title: "Transaksi Saya",
                    href: route("transactions.my"),
                    active: url === "/dashboard/transactions/my" ? true : false,
                    icon: <IconReceipt size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["my-transactions-access"]),
                },
            ],
        },
        {
            title: "Laporan",
            details: [

                {
                    title: "Laporan Produk",
                    icon: <IconChartArrowsVertical size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-sales-access", "report-sold-items-access", "report-stock-mutations-access", "profits-access"]),
                    subdetails: [
                        {
                            title: "Laporan Penjualan Produk",
                            href: route("reports.sales.index"),
                            active: url.startsWith("/dashboard/reports/sales"),
                            icon: (
                                <IconChartArrowsVertical size={20} strokeWidth={1.5} />
                            ),
                            permissions: hasAnyPermission(["report-sales-access"]),
                        },
                        {
                            title: "Laporan Produk Terjual",
                            href: route("reports.sold-items.index"),
                            active: url.startsWith("/dashboard/reports/sold-items"),
                            icon: <IconBooks size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-sold-items-access"]),
                        },
                        {
                            title: "Laporan Kelola Stok",
                            href: route("reports.stock-mutations.index"),
                            active: url.startsWith("/dashboard/reports/stock-mutations"),
                            icon: <IconTable size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-stock-mutations-access"]),
                        },
                        {
                            title: "Laporan Profit Produk",
                            href: route("reports.profits.index"),
                            active: url.startsWith("/dashboard/reports/profits"),
                            icon: <IconChartBarPopular size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["profits-access"]),
                        },
                    ],
                },
                {
                    title: "Laporan Booking Schedule",
                    href: route("reports.booking.index"),
                    active: url.startsWith("/dashboard/reports/booking"),
                    icon: <IconCalendarEvent size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-booking-access"]),
                },
                {
                    title: "Laporan Appointment",
                    href: route("reports.appointment.index"),
                    active: url.startsWith("/dashboard/reports/appointment"),
                    icon: <IconCalendarClock size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-appointment-access"]),
                },
                {
                    title: "Laporan Membership",
                    icon: <IconBadge size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-membership-access", "report-membership-validity-access", "report-membership-extension-access", "report-membership-transfer-access"]),
                    subdetails: [
                        {
                            title: "Laporan Transaksi Membership",
                            href: route("reports.membership.index"),
                            active: url.startsWith("/dashboard/reports/membership") && !url.startsWith("/dashboard/reports/membership-transfer") && !url.startsWith("/dashboard/reports/membership-extension") && !url.startsWith("/dashboard/reports/membership-validity"),
                            icon: <IconBadge size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-membership-access"]),
                        },
                        {
                            title: "Laporan Validity Membership",
                            href: route("reports.membership-validity.index"),
                            active: url.startsWith("/dashboard/reports/membership-validity"),
                            icon: <IconBadge size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-membership-validity-access"]),
                        },
                        {
                            title: "Laporan Perpanjang Membership",
                            href: route("reports.membership-extension.index"),
                            active: url.startsWith("/dashboard/reports/membership-extension"),
                            icon: <IconBadge size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-membership-extension-access"]),
                        },
                        {
                            title: "Laporan transfer membership",
                            href: route("reports.membership-transfer.index"),
                            active: url.startsWith("/dashboard/reports/membership-transfer"),
                            icon: <IconBadge size={20} strokeWidth={1.5} />,
                            permissions: hasAnyPermission(["report-membership-transfer-access"]),
                        },
                    ],
                },
                {
                    title: "Laporan Trainer",
                    href: route("reports.trainers.index"),
                    active: url.startsWith("/dashboard/reports/trainers"),
                    icon: <IconUsers size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-trainers-access"]),
                },
                {
                    title: "Laporan Rekam Medis",
                    href: route("reports.medical-records.index"),
                    active: url.startsWith("/dashboard/reports/medical-records"),
                    icon: <IconHeartbeat size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-medical-records-access"]),
                },
                {
                    title: "Laporan Keuangan Cash",
                    href: route("reports.cash.index"),
                    active: url.startsWith("/dashboard/reports/cash"),
                    icon: (
                        <IconChartInfographic size={20} strokeWidth={1.5} />
                    ),
                    permissions: hasAnyPermission(["report-cash-access"]),
                },
                {
                    title: "Laporan Otorisasi",
                    href: route("reports.authorizations.index"),
                    active: url.startsWith("/dashboard/reports/authorizations"),
                    icon: <IconFileCertificate size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["report-authorizations-access"]),
                },
            ],
        },
        {
            title: "User Management",
            details: [
                {
                    title: "Hak Akses",
                    href: route("permissions.index"),
                    active: url === "/dashboard/permissions" ? true : false, // Update comparison here
                    icon: <IconUserBolt size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["permissions-access"]),
                },
                {
                    title: "Akses Group",
                    href: route("roles.index"),
                    active: url === "/dashboard/roles" ? true : false, // Update comparison here
                    icon: <IconUserShield size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["roles-access"]),
                },
                {
                    title: "Pengguna",
                    icon: <IconUsers size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["users-access"]),
                    subdetails: [
                        {
                            title: "Data Pengguna",
                            href: route("users.index"),
                            icon: <IconTable size={20} strokeWidth={1.5} />,
                            active: url === "/dashboard/users" ? true : false,
                            permissions: hasAnyPermission(["users-access"]),
                        },
                        {
                            title: "Tambah Data Pengguna",
                            href: route("users.create"),
                            icon: (
                                <IconCirclePlus size={20} strokeWidth={1.5} />
                            ),
                            active:
                                url === "/dashboard/users/create"
                                    ? true
                                    : false,
                            permissions: hasAnyPermission(["users-create"]),
                        },
                    ],
                },
            ],
        },
        {
            title: "Pengaturan",
            details: [
                {
                    title: "Profile Bisnis",
                    href: route("settings.business-profile.edit"),
                    active: url === "/dashboard/settings/business-profile",
                    icon: <IconBuildingStore size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["business-profile-settings-access"]),
                },
                {
                    title: "Pengaturan Akun",
                    href: route("settings.account.edit"),
                    active: url === "/dashboard/settings/account",
                    icon: <IconUserCircle size={20} strokeWidth={1.5} />,
                    permissions: true,
                },
                {
                    title: "Aktivasi Payment",
                    href: route("settings.payment-activation.edit"),
                    active: url === "/dashboard/settings/payments/activation",
                    icon: <IconWallet size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["payment-activation-access"]),
                },
                {
                    title: "Payment Gateway",
                    href: route("settings.payments.edit"),
                    active: url === "/dashboard/settings/payments",
                    icon: <IconCreditCard size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["payment-settings-access"]),
                },
                {
                    title: "Kelola Gambar Landing Page",
                    href: route("settings.landing-page.edit"),
                    active: url === "/dashboard/settings/landing-page",
                    icon: <IconPhoto size={20} strokeWidth={1.5} />,
                    permissions: hasAnyPermission(["landing-page-settings-access"]),
                },
                {
                    title: <span className="text-red-500 hover:text-red-600">Logout</span>,
                    href: route("logout"),
                    method: "post",
                    as: "button",
                    icon: <IconLogout size={20} strokeWidth={1.5} className="text-red-500" />,
                    permissions: true,
                }
            ],
        },
    ];

    return menuNavigation;
}

export { Menu };
export default Menu;
