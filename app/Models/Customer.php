<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Customer extends Model
{
    use HasFactory;
    
    /**
     * fillable
     *
     * @var array
     */
    protected $fillable = [
        'user_id', 'name', 'no_telp', 'address', 'gender', 'date_of_birth', 'photo', 'credit', 'medical_risk_level'
    ];

    protected $casts = [
        'date_of_birth' => 'date',
    ];

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function questionnaireAnswers(): HasMany
    {
        return $this->hasMany(CustomerAnswer::class);
    }

    public function medicalRecords(): HasMany
    {
        return $this->hasMany(CustomerMedicalRecord::class)->orderByDesc('recorded_at')->orderByDesc('created_at');
    }
}
