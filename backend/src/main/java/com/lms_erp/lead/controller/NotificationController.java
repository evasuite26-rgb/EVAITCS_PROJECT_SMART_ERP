package com.lms_erp.lead.controller;

import com.lms_erp.lead.dto.NotificationPageResponse;
import com.lms_erp.lead.dto.NotificationResponse;
import com.lms_erp.lead.service.NotificationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
// Added by Srishti Nigam - 24 Nov 2026 - COUNSELLOR_TEAM_LEAD allowed along with COUNSELLOR
@PreAuthorize(
        "hasAnyRole(" +
                "'ADMIN'," +
                "'EMPLOYEE'," +
                "'COUNSELLOR','COUNSELLOR_TEAM_LEAD'," +
                "'STUDENT'," +
                "'LEAD'," +
                "'TRAINER'," +
                "'EXTERNAL_TRAINER'," +
                "'TEAMLEAD'," +
                "'TEAMSALES'," +
                "'INTERVIEW_COORDINATOR'," +
                "'CANDIDATE_COORDINATOR'," +
                "'PROJECT_COORDINATOR'," +
                "'MANAGEMENT'"+
                ")"
)
public class NotificationController {

    private final NotificationService notificationService;


    // =====================================================
    // GET MY NOTIFICATIONS
    // =====================================================

    @GetMapping("/my")
    public ResponseEntity<List<NotificationResponse>>
    getUserNotifications() {

        return ResponseEntity.ok(
                notificationService.getUserNotifications()
        );
    }


    // =====================================================
    // PAGINATED NOTIFICATIONS
    // =====================================================

    @GetMapping("/page")
    public ResponseEntity<NotificationPageResponse>
    getNotificationPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {

        return ResponseEntity.ok(
                notificationService.getNotificationPage(
                        page,
                        size
                )
        );
    }


    // =====================================================
    // UNREAD NOTIFICATIONS
    // =====================================================

    @GetMapping("/unread")
    public ResponseEntity<List<NotificationResponse>>
    getUnreadNotifications() {

        return ResponseEntity.ok(
                notificationService.getUnreadNotifications()
        );
    }


    // =====================================================
    // MARK AS READ
    // =====================================================

    @PutMapping("/{notificationId}/read")
    public ResponseEntity<String>
    markAsRead(
            @PathVariable Long notificationId
    ) {

        notificationService.markAsRead(
                notificationId
        );

        return ResponseEntity.ok(
                "Notification marked as read successfully."
        );
    }


    // =====================================================
    // UNREAD COUNT
    // =====================================================

    @GetMapping("/unread-count")
    public ResponseEntity<Long>
    getUnreadCount() {

        return ResponseEntity.ok(
                notificationService.getUnreadCount()
        );
    }

}