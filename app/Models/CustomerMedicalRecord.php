<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CustomerMedicalRecord extends Model
{
    use HasFactory;

    public const PROGRESS_STATUS_LABELS = [
        'new' => 'Perlu Pantauan',
        'in_progress' => 'Dalam Penanganan',
        'improving' => 'Membaik',
        'recovered' => 'Pulih / Normal',
    ];

    public const RISK_LEVEL_LABELS = [
        'normal' => 'Normal',
        'medium' => 'Perlu Penanganan',
        'high' => 'Risiko Tinggi',
    ];

    protected $fillable = [
        'customer_id',
        'trainer_id',
        'created_by',
        'recorded_at',
        'condition',
        'treatment_note',
        'progress_status',
    ];

    protected $casts = [
        'recorded_at' => 'date',
    ];

    public function customer(): BelongsTo
    {
        return $this->belongsTo(Customer::class);
    }

    public function trainer(): BelongsTo
    {
        return $this->belongsTo(Trainer::class);
    }

    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function getProgressStatusLabelAttribute(): string
    {
        return self::PROGRESS_STATUS_LABELS[$this->progress_status] ?? $this->progress_status;
    }
}
