package com.BCSTech.SmartBill.notification.service;

import com.BCSTech.SmartBill.common.exception.AppException;
import com.BCSTech.SmartBill.notification.dto.NotificationDTOs.NotificationResponse;
import com.BCSTech.SmartBill.notification.model.Notification;
import com.BCSTech.SmartBill.notification.model.NotificationType;
import com.BCSTech.SmartBill.notification.repository.NotificationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.mongodb.core.MongoTemplate;

import java.util.HashSet;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificationServiceTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private MongoTemplate mongoTemplate;

    private NotificationService notificationService;

    @BeforeEach
    void setUp() {
        notificationService = new NotificationService(notificationRepository, mongoTemplate);
    }

    @Test
    void markRead_onCompanyBroadcastTracksPerUserWithoutAffectingTeammates() {
        Notification broadcast = Notification.builder()
                .id("notif-1")
                .companyId("comp-1")
                .userId(null)
                .type(NotificationType.GENERAL)
                .title("GST Update")
                .message("File GSTR-1")
                .read(false)
                .readByUserIds(new HashSet<>())
                .build();

        when(notificationRepository.findByIdAndCompanyId("notif-1", "comp-1"))
                .thenReturn(Optional.of(broadcast));
        when(notificationRepository.save(any())).thenAnswer(inv -> inv.getArgument(0));

        NotificationResponse forUserA = notificationService.markRead("notif-1", "comp-1", "user-A");

        assertTrue(forUserA.isRead());
        assertFalse(broadcast.isRead()); // global flag stays false
        assertTrue(broadcast.isReadByUser("user-A"));
        assertFalse(broadcast.isReadByUser("user-B"));
    }

    @Test
    void markRead_rejectsOtherUsersPersonalNotification() {
        Notification personal = Notification.builder()
                .id("notif-2")
                .companyId("comp-1")
                .userId("user-A")
                .type(NotificationType.USER_INVITED)
                .title("Welcome")
                .build();

        when(notificationRepository.findByIdAndCompanyId("notif-2", "comp-1"))
                .thenReturn(Optional.of(personal));

        assertThrows(AppException.class,
                () -> notificationService.markRead("notif-2", "comp-1", "user-B"));
        verify(notificationRepository, never()).save(any());
    }
}
