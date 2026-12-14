<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class MediaStorageService
{
    /**
     * Store a base64 data URI or UploadedFile into Cloudflare R2 (if configured)
     * or Supabase Storage public bucket `quick-jek-uploads` so PostgreSQL never
     * stores heavy binary/base64 image payloads.
     */
    public static function storeImage(string|UploadedFile|null $input, string $folder = 'uploads'): ?string
    {
        if ($input === null || $input === '') {
            return null;
        }

        // Already an external URL
        if (is_string($input) && (str_starts_with($input, 'http://') || str_starts_with($input, 'https://'))) {
            return $input;
        }

        $bytes = null;
        $mime = 'image/jpeg';

        if ($input instanceof UploadedFile) {
            $bytes = file_get_contents($input->getRealPath());
            $mime = $input->getMimeType() ?: 'image/jpeg';
        } elseif (is_string($input)) {
            if (preg_match('/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s', $input, $m)) {
                $mime = $m[1];
                $bytes = base64_decode($m[2], true);
            } else {
                $bytes = base64_decode($input, true);
            }
        }

        if (! $bytes) {
            return is_string($input) ? $input : null;
        }

        $ext = match ($mime) {
            'image/png' => 'png',
            'image/webp' => 'webp',
            'image/gif' => 'gif',
            default => 'jpg',
        };
        $objectPath = trim($folder, '/') . '/' . date('Y/m') . '/' . Str::uuid()->toString() . '.' . $ext;

        // 1. Try Cloudflare R2 if configured
        $r2Url = self::uploadToCloudflareR2($objectPath, $bytes, $mime);
        if ($r2Url) {
            return $r2Url;
        }

        // 2. Upload to Supabase Storage public bucket (quick-jek-uploads)
        $sbUrl = self::uploadToSupabaseStorage($objectPath, $bytes, $mime);
        if ($sbUrl) {
            return $sbUrl;
        }

        // Fallback safely if storage is unreachable
        return is_string($input) ? $input : ("data:{$mime};base64," . base64_encode($bytes));
    }

    private static function uploadToSupabaseStorage(string $objectPath, string $bytes, string $mime): ?string
    {
        $baseUrl = rtrim((string) (getenv('SUPABASE_URL') ?: env('SUPABASE_URL', 'https://udpozocntwktfnxmqcqx.supabase.co')), '/');
        $apiKey = trim((string) (getenv('SUPABASE_SERVICE_ROLE_KEY') ?: getenv('SUPABASE_PUBLISHABLE_KEY') ?: env('SUPABASE_PUBLISHABLE_KEY', '')));
        $bucket = 'quick-jek-uploads';

        if ($baseUrl === '' || $apiKey === '') {
            return null;
        }

        try {
            $resp = Http::timeout(12)
                ->withHeaders([
                    'apikey' => $apiKey,
                    'Authorization' => 'Bearer ' . $apiKey,
                    'Content-Type' => $mime,
                    'x-upsert' => 'true',
                ])
                ->withBody($bytes, $mime)
                ->post("{$baseUrl}/storage/v1/object/{$bucket}/{$objectPath}");

            if ($resp->successful()) {
                return "{$baseUrl}/storage/v1/object/public/{$bucket}/{$objectPath}";
            }
        } catch (\Throwable $e) {
            // Fall through safely
        }

        return null;
    }

    private static function uploadToCloudflareR2(string $objectPath, string $bytes, string $mime): ?string
    {
        $endpoint = rtrim((string) getenv('R2_ENDPOINT'), '/');
        $accessKey = trim((string) getenv('R2_ACCESS_KEY_ID'));
        $secretKey = trim((string) getenv('R2_SECRET_ACCESS_KEY'));
        $bucket = trim((string) (getenv('R2_BUCKET') ?: 'quick-jek-uploads'));
        $publicUrl = rtrim((string) getenv('R2_PUBLIC_URL'), '/');

        if ($endpoint === '' || $accessKey === '' || $secretKey === '' || $publicUrl === '') {
            return null;
        }

        try {
            $host = parse_url($endpoint, PHP_URL_HOST);
            $region = 'auto';
            $service = 's3';
            $amzDate = gmdate('Ymd\THis\Z');
            $dateStamp = gmdate('Ymd');
            $payloadHash = hash('sha256', $bytes);
            $canonicalUri = '/' . $bucket . '/' . ltrim($objectPath, '/');
            $canonicalHeaders = "host:{$host}\nx-amz-content-sha256:{$payloadHash}\nx-amz-date:{$amzDate}\n";
            $signedHeaders = 'host;x-amz-content-sha256;x-amz-date';
            $canonicalRequest = "PUT\n{$canonicalUri}\n\n{$canonicalHeaders}\n{$signedHeaders}\n{$payloadHash}";

            $credentialScope = "{$dateStamp}/{$region}/{$service}/aws4_request";
            $stringToSign = "AWS4-HMAC-SHA256\n{$amzDate}\n{$credentialScope}\n" . hash('sha256', $canonicalRequest);

            $kDate = hash_hmac('sha256', $dateStamp, 'AWS4' . $secretKey, true);
            $kRegion = hash_hmac('sha256', $region, $kDate, true);
            $kService = hash_hmac('sha256', $service, $kRegion, true);
            $kSigning = hash_hmac('sha256', 'aws4_request', $kService, true);
            $signature = hash_hmac('sha256', $stringToSign, $kSigning);

            $authHeader = "AWS4-HMAC-SHA256 Credential={$accessKey}/{$credentialScope}, SignedHeaders={$signedHeaders}, Signature={$signature}";

            $resp = Http::timeout(12)
                ->withHeaders([
                    'Authorization' => $authHeader,
                    'x-amz-date' => $amzDate,
                    'x-amz-content-sha256' => $payloadHash,
                    'Content-Type' => $mime,
                ])
                ->withBody($bytes, $mime)
                ->put("{$endpoint}{$canonicalUri}");

            if ($resp->successful()) {
                return "{$publicUrl}/{$objectPath}";
            }
        } catch (\Throwable $e) {
            // Fall back to Supabase Storage
        }

        return null;
    }
}
