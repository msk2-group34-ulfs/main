package com.ousl.lfs.ousl_lfs_backend.notification.service;

import com.ousl.lfs.ousl_lfs_backend.auth.service.MailService;
import com.ousl.lfs.ousl_lfs_backend.common.dto.PageResponse;
import com.ousl.lfs.ousl_lfs_backend.notification.dto.NotificationResponse;
import com.ousl.lfs.ousl_lfs_backend.notification.model.Notification;
import com.ousl.lfs.ousl_lfs_backend.notification.repo.NotificationRepository;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private static final Set<String> VALID_FREQUENCIES = Set.of("IMMEDIATE", "DAILY", "WEEKLY");

    private final NotificationRepository repo;
    private final UserRepository userRepo;
    private final MailService mailService;

    public record NotificationPreferencesDto(
            List<String> channels,
            String frequency,
            String quietHoursStart,
            String quietHoursEnd,
            boolean mutedTemporarily
    ) {}

    @Transactional
    public void notify(User user, String type, String title, String message, String link, boolean sendEmail) {
        if (user == null) return;
        Notification n = new Notification();
        n.setUser(user);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        n.setLink(link);
        n.setRead(false);
        repo.save(n);

        if (sendEmail && user.isEmailNotifications() && !user.isMutedTemporarily()) {
            mailService.sendGenericNotification(user.getEmail(), title, message);
        }
    }

    @Transactional(readOnly = true)
    public NotificationPreferencesDto getPreferences(String email) {
        User u = userRepo.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));
        return toPrefsDto(u);
    }

    @Transactional
    public NotificationPreferencesDto updatePreferences(String email, NotificationPreferencesDto req) {
        User u = userRepo.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "User not found"));

        if (req.channels() != null) {
            List<String> upper = req.channels().stream()
                    .filter(c -> c != null && !c.isBlank())
                    .map(c -> c.trim().toUpperCase())
                    .toList();
            u.setEmailNotifications(upper.isEmpty() || upper.contains("EMAIL"));
            u.setSmsNotifications(upper.contains("SMS"));
        }
        if (req.frequency() != null && VALID_FREQUENCIES.contains(req.frequency().trim().toUpperCase())) {
            u.setNotificationFrequency(req.frequency().trim().toUpperCase());
        }
        if (req.quietHoursStart() != null) {
            u.setQuietHoursStart(req.quietHoursStart().trim());
        }
        if (req.quietHoursEnd() != null) {
            u.setQuietHoursEnd(req.quietHoursEnd().trim());
        }
        u.setMutedTemporarily(req.mutedTemporarily());

        userRepo.save(u);
        return toPrefsDto(u);
    }

    private NotificationPreferencesDto toPrefsDto(User u) {
        List<String> channels = new ArrayList<>();
        if (u.isEmailNotifications()) channels.add("EMAIL");
        if (u.isSmsNotifications()) channels.add("SMS");
        if (channels.isEmpty()) channels.add("EMAIL");
        return new NotificationPreferencesDto(
                channels,
                u.getNotificationFrequency() == null ? "IMMEDIATE" : u.getNotificationFrequency(),
                u.getQuietHoursStart() == null ? "22:00" : u.getQuietHoursStart(),
                u.getQuietHoursEnd() == null ? "07:00" : u.getQuietHoursEnd(),
                u.isMutedTemporarily()
        );
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> listForUser(String email, Pageable pageable) {
        Page<NotificationResponse> page = repo.findByUser_EmailOrderByCreatedAtDesc(email, pageable)
                .map(NotificationResponse::from);
        return PageResponse.from(page);
    }

    @Transactional(readOnly = true)
    public long unreadCount(String email) {
        return repo.countByUser_EmailAndReadFalse(email);
    }

    @Transactional
    public void markRead(String email, Long id) {
        Notification n = repo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found"));
        if (!n.getUser().getEmail().equalsIgnoreCase(email)) {
            throw new SecurityException("Not allowed to modify this notification");
        }
        n.setRead(true);
        repo.save(n);
    }

    @Transactional
    public void markAllRead(String email) {
        repo.markAllReadByEmail(email);
    }
}
