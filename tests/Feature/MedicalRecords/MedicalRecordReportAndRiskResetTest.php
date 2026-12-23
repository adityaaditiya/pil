<?php

namespace Tests\Feature\MedicalRecords;

use App\Models\Customer;
use App\Models\CustomerMedicalRecord;
use App\Models\Trainer;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class MedicalRecordReportAndRiskResetTest extends TestCase
{
    use RefreshDatabase;

    private function createAdminUser(): User
    {
        $role = Role::firstOrCreate(['name' => 'super-admin', 'guard_name' => 'web']);
        Permission::firstOrCreate(['name' => 'report-medical-records-access', 'guard_name' => 'web']);
        Permission::firstOrCreate(['name' => 'customers-access', 'guard_name' => 'web']);
        Permission::firstOrCreate(['name' => 'customers-edit', 'guard_name' => 'web']);

        $user = User::factory()->create();
        $user->assignRole($role);

        return $user;
    }

    public function test_summary_counts_unique_customers_by_latest_record_status(): void
    {
        $admin = $this->createAdminUser();

        // Pelanggan A: catatan lama in_progress, catatan baru recovered
        $customerA = Customer::create([
            'name' => 'Pelanggan A',
            'medical_risk_level' => 'normal',
        ]);
        CustomerMedicalRecord::create([
            'customer_id' => $customerA->id,
            'created_by' => $admin->id,
            'recorded_at' => '2026-12-20',
            'condition' => 'Nyeri bahu',
            'treatment_note' => 'Modifikasi gerakan',
            'progress_status' => 'in_progress',
        ]);
        CustomerMedicalRecord::create([
            'customer_id' => $customerA->id,
            'created_by' => $admin->id,
            'recorded_at' => '2026-12-22',
            'condition' => 'Nyeri bahu',
            'treatment_note' => 'Sudah pulih penuh',
            'progress_status' => 'recovered',
        ]);

        // Pelanggan B: dua catatan di tanggal sama -> harus ambil id terbesar ('new')
        $customerB = Customer::create([
            'name' => 'Pelanggan B',
            'medical_risk_level' => 'high',
        ]);
        CustomerMedicalRecord::create([
            'customer_id' => $customerB->id,
            'created_by' => $admin->id,
            'recorded_at' => '2026-12-21',
            'condition' => 'Cedera lutut',
            'treatment_note' => 'Observasi awal',
            'progress_status' => 'in_progress',
        ]);
        CustomerMedicalRecord::create([
            'customer_id' => $customerB->id,
            'created_by' => $admin->id,
            'recorded_at' => '2026-12-21',
            'condition' => 'Cedera lutut kambuh',
            'treatment_note' => 'Perlu pantauan ketat',
            'progress_status' => 'new',
        ]);

        // Pelanggan C: catatan terakhir in_progress
        $customerC = Customer::create([
            'name' => 'Pelanggan C',
            'medical_risk_level' => 'medium',
        ]);
        CustomerMedicalRecord::create([
            'customer_id' => $customerC->id,
            'created_by' => $admin->id,
            'recorded_at' => '2026-12-19',
            'condition' => 'Lower back pain',
            'treatment_note' => 'Latihan core ringan',
            'progress_status' => 'in_progress',
        ]);

        $response = $this->actingAs($admin)->get(route('reports.medical-records.index'));

        $response->assertStatus(200);
        $response->assertInertia(fn (Assert $page) => $page
            ->component('Dashboard/Reports/MedicalRecords')
            ->where('summary.total_records', 5)
            ->where('summary.unique_customers', 3)
            ->where('summary.needs_attention', 1)
            ->where('summary.in_progress', 1)
            ->where('summary.improving_or_recovered', 1)
            ->has('records.data', 5)
        );
    }

    public function test_storing_recovered_record_automatically_resets_customer_risk_level_to_normal(): void
    {
        $admin = $this->createAdminUser();
        $trainerUser = User::factory()->create();
        $trainer = Trainer::create([
            'user_id' => $trainerUser->id,
            'name' => 'Coach Budi',
        ]);

        $customer = Customer::create([
            'name' => 'Pelanggan A',
            'medical_risk_level' => 'high',
        ]);

        // Tanpa trainer_id harus ditolak (422)
        $missingTrainerResponse = $this->actingAs($admin)->postJson(
            route('customers.medical-records.store', $customer->id),
            [
                'recorded_at' => '2026-12-20',
                'condition' => 'Nyeri punggung bawah',
                'treatment_note' => 'Kurangi beban pegas',
                'progress_status' => 'in_progress',
            ]
        );
        $missingTrainerResponse->assertStatus(422)
            ->assertJsonValidationErrors(['trainer_id']);

        // Simpan catatan in_progress dulu -> medical_risk_level tetap high
        $inProgressResponse = $this->actingAs($admin)->postJson(
            route('customers.medical-records.store', $customer->id),
            [
                'recorded_at' => '2026-12-20',
                'trainer_id' => $trainer->id,
                'condition' => 'Nyeri punggung bawah',
                'treatment_note' => 'Kurangi beban pegas',
                'progress_status' => 'in_progress',
            ]
        );

        $inProgressResponse->assertStatus(201)
            ->assertJsonPath('medical_risk_level', 'high');
        $this->assertSame('high', $customer->fresh()->medical_risk_level);

        // Simpan catatan recovered -> medical_risk_level otomatis berubah ke normal
        $recoveredResponse = $this->actingAs($admin)->postJson(
            route('customers.medical-records.store', $customer->id),
            [
                'recorded_at' => '2026-12-22',
                'trainer_id' => $trainer->id,
                'condition' => 'Nyeri punggung bawah',
                'treatment_note' => 'Sudah pulih, gerakan normal',
                'progress_status' => 'recovered',
            ]
        );

        $recoveredResponse->assertStatus(201)
            ->assertJsonPath('medical_risk_level', 'normal');
        $this->assertSame('normal', $customer->fresh()->medical_risk_level);

        // Verifikasi di Laporan Rekam Medis: Pelanggan A hanya di Membaik / Pulih (bukan Dalam Penanganan) dan risk_level = normal
        $reportResponse = $this->actingAs($admin)->get(route('reports.medical-records.index'));
        $reportResponse->assertStatus(200);
        $reportResponse->assertInertia(fn (Assert $page) => $page
            ->where('summary.total_records', 2)
            ->where('summary.unique_customers', 1)
            ->where('summary.needs_attention', 0)
            ->where('summary.in_progress', 0)
            ->where('summary.improving_or_recovered', 1)
            ->where('records.data.0.customer.medical_risk_level', 'normal')
            ->where('records.data.1.customer.medical_risk_level', 'normal')
        );
    }
}
