package com.ousl.lfs.ousl_lfs_backend;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.ousl.lfs.ousl_lfs_backend.user.model.User;
import com.ousl.lfs.ousl_lfs_backend.user.repo.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class OuslLfsBackendApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Test
    void contextLoads() {
        assertThat(userRepository.existsByEmail("admin@ousl.lk")).isTrue();
    }

    @Test
    void fullEndToEndNextJsAndBackendWorkflow() throws Exception {
        String studentEmail = "nextjs.student@ousl.lk";
        String staffEmail = "nextjs.staff@ou.ac.lk";
        String pass = "Strong@1234";

        // 1. Register with universityId (Next.js payload shape)
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Next Student",
                                "email", studentEmail,
                                "universityId", "s23010597",
                                "password", pass,
                                "role", "STUDENT"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userId").isNotEmpty());

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Next Staff",
                                "email", staffEmail,
                                "universityId", "staff-4412",
                                "password", pass
                        ))))
                .andExpect(status().isOk());

        // 2. Accounts are immediately enabled without email verification
        User student = userRepository.findByEmail(studentEmail).orElseThrow();
        User staff = userRepository.findByEmail(staffEmail).orElseThrow();
        assertThat(student.getUniversityId()).isEqualTo("s23010597");
        assertThat(student.isEnabled()).isTrue();
        assertThat(staff.getRole()).isEqualTo("STAFF");
        assertThat(staff.isEnabled()).isTrue();

        // 3. Login immediately & verify universityId returned
        String studentJwt = loginAndGetToken(studentEmail, pass);
        String staffJwt = loginAndGetToken(staffEmail, pass);
        String adminJwt = loginAndGetToken("admin@ousl.lk", "Admin@12345");

        // 4. Student reports lost item using Next.js category label ("Wallets, Purses & Cash")
        MvcResult lostRes = mockMvc.perform(multipart("/api/lost-items")
                        .header("Authorization", "Bearer " + studentJwt)
                        .param("category", "Wallets, Purses & Cash")
                        .param("description", "Brown leather bi-fold wallet containing university library card")
                        .param("lostLocation", "Nawala Main Campus — Cafeteria & Canteen")
                        .param("lostDate", "2026-12-06")
                        .param("lostTime", "13:30")
                        .param("serialNumberOrMarkings", "LIB-23010597")
                        .param("estimatedValue", "8500"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryLabel").value("Wallets, Purses & Cash"))
                .andReturn();
        Long lostId = objectMapper.readTree(lostRes.getResponse().getContentAsString()).get("id").asLong();

        // 5. Staff reports matching found item with IN_APP contact method
        MvcResult foundRes = mockMvc.perform(multipart("/api/found-items")
                        .header("Authorization", "Bearer " + staffJwt)
                        .param("category", "Wallets, Purses & Cash")
                        .param("description", "Found brown leather bi-fold wallet near cafeteria table")
                        .param("foundLocation", "Nawala Main Campus — Cafeteria & Canteen")
                        .param("foundDate", "2026-12-06")
                        .param("foundTime", "14:00")
                        .param("possessionStatus", "OFFICE")
                        .param("holdingLocationDetails", "Nawala Main Gate Security Desk")
                        .param("preferredContactMethod", "IN_APP")
                        .param("serialNumberOrMarkings", "LIB-23010597"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.matchCount").value(1))
                .andReturn();
        Long foundId = objectMapper.readTree(foundRes.getResponse().getContentAsString()).get("id").asLong();

        // 6. Public search for both found & lost items using Next.js category label
        mockMvc.perform(get("/api/found-items/search")
                        .param("category", "Wallets, Purses & Cash"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        mockMvc.perform(get("/api/lost-items/search")
                        .param("category", "Wallets, Purses & Cash"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalElements").value(1));

        // 7. Next.js unified user match suggestions endpoint + feedback
        MvcResult matchesRes = mockMvc.perform(get("/api/matches")
                        .header("Authorization", "Bearer " + studentJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lostItemId").value(lostId))
                .andExpect(jsonPath("$[0].item.id").value(foundId))
                .andReturn();
        Long matchId = objectMapper.readTree(matchesRes.getResponse().getContentAsString())
                .get(0).get("matchId").asLong();

        mockMvc.perform(patch("/api/matches/" + matchId + "/feedback")
                        .header("Authorization", "Bearer " + studentJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("confidence", "HIGH"))))
                .andExpect(status().isOk());

        // 8. Notification preferences GET & PUT (FR22)
        mockMvc.perform(put("/api/notifications/preferences")
                        .header("Authorization", "Bearer " + studentJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "channels", List.of("EMAIL", "SMS"),
                                "frequency", "DAILY",
                                "quietHoursStart", "21:30",
                                "quietHoursEnd", "06:30",
                                "mutedTemporarily", false
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frequency").value("DAILY"))
                .andExpect(jsonPath("$.channels.length()").value(2));

        // 9. Claim submission -> Admin review (/review) -> Pickup slot range -> Collected
        MvcResult claimRes = mockMvc.perform(multipart("/api/claims")
                        .header("Authorization", "Bearer " + studentJwt)
                        .param("foundItemId", String.valueOf(foundId))
                        .param("ownershipDescription", "Contains library card LIB-23010597 and canteen receipt")
                        .param("proofDetails", "Serial/Receipt: LIB-23010597"))
                .andExpect(status().isOk())
                .andReturn();
        Long claimId = objectMapper.readTree(claimRes.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/admin/claims/" + claimId + "/review")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "adminNote", "Library card verified."
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"));

        String start = LocalDateTime.now().plusDays(1).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
        String end = LocalDateTime.now().plusDays(1).plusHours(1).format(DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm"));
        mockMvc.perform(patch("/api/claims/" + claimId + "/pickup")
                        .header("Authorization", "Bearer " + studentJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "pickupLocation", "Nawala Main Campus — Main Library",
                                "slotStart", start,
                                "slotEnd", end
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pickupSlotEnd").isNotEmpty());

        // 10. Admin unified inventory, UNCLAIMED_HOLDERS broadcast, and PDF export
        mockMvc.perform(get("/api/admin/inventory")
                        .header("Authorization", "Bearer " + adminJwt))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));

        mockMvc.perform(post("/api/admin/communications")
                        .header("Authorization", "Bearer " + adminJwt)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "targetGroup", "UNCLAIMED_HOLDERS",
                                "subject", "Pickup Reminder",
                                "message", "Please collect approved items before Friday.",
                                "channels", List.of("EMAIL")
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.queuedCount").isNumber());

        MvcResult pdfRes = mockMvc.perform(get("/api/admin/reports/export")
                        .header("Authorization", "Bearer " + adminJwt)
                        .param("period", "MONTHLY")
                        .param("format", "PDF"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", "application/pdf"))
                .andReturn();
        byte[] pdfBytes = pdfRes.getResponse().getContentAsByteArray();
        assertThat(new String(pdfBytes, 0, 8)).startsWith("%PDF-1.4");
    }

    private String loginAndGetToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "password", password
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.get("token").asText();
    }
}
