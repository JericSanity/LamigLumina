
<?php

function isValidTimeRange($start, $end) {
    return strtotime($start) !== false
        && strtotime($end) !== false
        && strtotime($start) < strtotime($end);
}

function hasTechnicianConflict(
    PDO $pdo,
    $technicianId,
    $bookingDate,
    $startTime,
    $endTime,
    $excludeBookingId = null
) {
    $sql = "
        SELECT COUNT(*)
        FROM bookings
        WHERE technician_id = ?
        AND booking_date = ?
        AND status NOT IN ('cancelled')
        AND start_time < ?
        AND end_time > ?
    ";

    $params = [
        $technicianId,
        $bookingDate,
        $endTime,
        $startTime
    ];

    if ($excludeBookingId !== null) {
        $sql .= " AND id != ?";
        $params[] = $excludeBookingId;
    }

    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    return (int) $stmt->fetchColumn() > 0;
}

function calculateNextCleaningDate($lastServiceDate) {
    $date = new DateTime($lastServiceDate);
    $date->modify("+6 months");

    return $date->format("Y-m-d");
}
