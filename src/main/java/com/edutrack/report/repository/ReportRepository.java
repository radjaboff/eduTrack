package com.edutrack.report.repository;

import com.edutrack.report.domain.ReportGroupBy;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Hisobotlar uchun faqat o'qish qatlami: yig'indi so'rovlari to'g'ridan-to'g'ri SQL bilan.
 * MUHIM: har so'rov center_id bo'yicha cheklanadi (tenant izolyatsiyasi).
 */
@Repository
@RequiredArgsConstructor
public class ReportRepository {

    /** Davomat holatlarini sanash uchun umumiy SQL bo'lagi (PostgreSQL FILTER) */
    private static final String COUNTS = "COUNT(*) FILTER (WHERE a.status = 'PRESENT') AS present, "
            + "COUNT(*) FILTER (WHERE a.status = 'LATE') AS late, "
            + "COUNT(*) FILTER (WHERE a.status = 'ABSENT') AS absent";

    /** Davomat so'rovida faqat guruhning hozirgi faol o'quvchilarini qoldiruvchi shart */
    private static final String ACTIVE_ATTENDANCE_ONLY = " AND EXISTS (SELECT 1 FROM enrollments e "
            + "WHERE e.group_id = l.group_id AND e.student_id = a.student_id AND e.status = 'ACTIVE')";

    /** Baho so'rovida faqat guruhning hozirgi faol o'quvchilarini qoldiruvchi shart */
    private static final String ACTIVE_GRADE_ONLY = " AND EXISTS (SELECT 1 FROM enrollments e "
            + "WHERE e.group_id = g.group_id AND e.student_id = g.student_id AND e.status = 'ACTIVE')";

    /** Nomlangan parametrli JDBC vositasi */
    private final NamedParameterJdbcTemplate jdbc;

    /** O'quvchilar bo'yicha davomat sonlari (barcha guruhlar, butun davr): o'quvchi id'si -> sonlar */
    public Map<Long, AttendanceCounts> attendanceByStudent(Long centerId, Collection<Long> studentIds) {
        if (studentIds.isEmpty()) {
            return Map.of();
        }
        String sql = "SELECT a.student_id AS key_id, " + COUNTS + " FROM attendance a "
                + "WHERE a.center_id = :centerId AND a.student_id IN (:ids) GROUP BY a.student_id";
        return queryCounts(sql, new MapSqlParameterSource().addValue("centerId", centerId).addValue("ids", studentIds));
    }

    /** Bitta guruhdagi o'quvchilar bo'yicha davomat sonlari: o'quvchi id'si -> sonlar */
    public Map<Long, AttendanceCounts> attendanceByStudentInGroup(Long centerId, Long groupId) {
        String sql = "SELECT a.student_id AS key_id, " + COUNTS + " FROM attendance a "
                + "JOIN lessons l ON l.id = a.lesson_id "
                + "WHERE a.center_id = :centerId AND l.group_id = :groupId GROUP BY a.student_id";
        return queryCounts(sql, new MapSqlParameterSource().addValue("centerId", centerId).addValue("groupId", groupId));
    }

    /** Guruhlar bo'yicha davomat sonlari (faqat hozirgi faol o'quvchilar): guruh id'si -> sonlar */
    public Map<Long, AttendanceCounts> attendanceByGroupActiveOnly(Long centerId, Collection<Long> groupIds) {
        if (groupIds.isEmpty()) {
            return Map.of();
        }
        String sql = "SELECT l.group_id AS key_id, " + COUNTS + " FROM attendance a "
                + "JOIN lessons l ON l.id = a.lesson_id "
                + "WHERE a.center_id = :centerId AND l.group_id IN (:ids)" + ACTIVE_ATTENDANCE_ONLY
                + " GROUP BY l.group_id";
        return queryCounts(sql, new MapSqlParameterSource().addValue("centerId", centerId).addValue("ids", groupIds));
    }

    /** Markaz bo'yicha berilgan sana oralig'idagi (ikkala sana ham kiradi) umumiy davomat sonlari */
    public AttendanceCounts attendanceTotalInRange(Long centerId, LocalDate from, LocalDate to) {
        String sql = "SELECT " + COUNTS + " FROM attendance a JOIN lessons l ON l.id = a.lesson_id "
                + "WHERE a.center_id = :centerId AND l.lesson_date BETWEEN :from AND :to";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("centerId", centerId).addValue("from", from).addValue("to", to);
        AttendanceCounts result = jdbc.queryForObject(sql, params, (rs, rowNum) -> counts(rs));
        return result == null ? AttendanceCounts.EMPTY : result;
    }

    /** Guruhlar bo'yicha davomat sonlari, sana oralig'ida; groupId berilsa faqat shu guruh */
    public List<GroupAttendanceRow> attendanceByGroupInRange(Long centerId, Long groupId, LocalDate from, LocalDate to) {
        StringBuilder sql = new StringBuilder("SELECT l.group_id AS group_id, g.name AS group_name, " + COUNTS
                + " FROM attendance a JOIN lessons l ON l.id = a.lesson_id JOIN study_groups g ON g.id = l.group_id "
                + "WHERE a.center_id = :centerId AND l.lesson_date BETWEEN :from AND :to");
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("centerId", centerId).addValue("from", from).addValue("to", to);
        if (groupId != null) {
            // Shart faqat kerak bo'lganda qo'shiladi (null parametr PostgreSQL'da tur xatosi beradi)
            sql.append(" AND l.group_id = :groupId");
            params.addValue("groupId", groupId);
        }
        sql.append(" GROUP BY l.group_id, g.name ORDER BY g.name");
        return jdbc.query(sql.toString(), params,
                (rs, rowNum) -> new GroupAttendanceRow(rs.getLong("group_id"), rs.getString("group_name"), counts(rs)));
    }

    /** O'quvchilarning barcha baholari (barcha guruhlar) */
    public List<GradeRow> gradeRowsByStudents(Long centerId, Collection<Long> studentIds) {
        if (studentIds.isEmpty()) {
            return List.of();
        }
        String sql = "SELECT g.group_id, g.student_id, g.score, g.max_score, g.weight FROM grades g "
                + "WHERE g.center_id = :centerId AND g.student_id IN (:ids)";
        return jdbc.query(sql, new MapSqlParameterSource().addValue("centerId", centerId).addValue("ids", studentIds),
                (rs, rowNum) -> gradeRow(rs));
    }

    /** Guruhlardagi baholar (faqat hozirgi faol o'quvchilarniki) */
    public List<GradeRow> gradeRowsByGroupsActiveOnly(Long centerId, Collection<Long> groupIds) {
        if (groupIds.isEmpty()) {
            return List.of();
        }
        String sql = "SELECT g.group_id, g.student_id, g.score, g.max_score, g.weight FROM grades g "
                + "WHERE g.center_id = :centerId AND g.group_id IN (:ids)" + ACTIVE_GRADE_ONLY;
        return jdbc.query(sql, new MapSqlParameterSource().addValue("centerId", centerId).addValue("ids", groupIds),
                (rs, rowNum) -> gradeRow(rs));
    }

    /** Berilgan oraliqdagi tushum davrlar bo'yicha (bekor qilingan to'lovlarsiz); davrlar Toshkent vaqti bo'yicha */
    public List<RevenueRow> revenue(Long centerId, Instant from, Instant toExclusive, ReportGroupBy groupBy) {
        // sqlPattern faqat enum'dagi doimiy qiymat, foydalanuvchi matni emas
        String sql = "SELECT to_char(p.paid_at AT TIME ZONE 'Asia/Tashkent', '" + groupBy.sqlPattern() + "') AS period, "
                + "SUM(p.amount) AS amount FROM payments p "
                + "WHERE p.center_id = :centerId AND p.cancelled = FALSE AND p.paid_at >= :from AND p.paid_at < :to "
                + "GROUP BY 1 ORDER BY 1";
        MapSqlParameterSource params = new MapSqlParameterSource()
                .addValue("centerId", centerId)
                // pgjdbc Instant turini bilmaydi, shuning uchun OffsetDateTime beramiz
                .addValue("from", from.atOffset(ZoneOffset.UTC))
                .addValue("to", toExclusive.atOffset(ZoneOffset.UTC));
        return jdbc.query(sql, params, (rs, rowNum) -> new RevenueRow(rs.getString("period"), rs.getBigDecimal("amount")));
    }

    /** "key_id" ustuni bo'yicha davomat sonlarini xaritaga yig'adi */
    private Map<Long, AttendanceCounts> queryCounts(String sql, MapSqlParameterSource params) {
        Map<Long, AttendanceCounts> result = new HashMap<>();
        jdbc.query(sql, params, (RowCallbackHandler) rs -> result.put(rs.getLong("key_id"), counts(rs)));
        return result;
    }

    /** Joriy qatordan present, late, absent ustunlarini o'qiydi */
    private AttendanceCounts counts(ResultSet rs) throws SQLException {
        return new AttendanceCounts(rs.getLong("present"), rs.getLong("late"), rs.getLong("absent"));
    }

    /** Joriy qatordan baho ma'lumotlarini o'qiydi */
    private GradeRow gradeRow(ResultSet rs) throws SQLException {
        return new GradeRow(rs.getLong("group_id"), rs.getLong("student_id"), rs.getBigDecimal("score"),
                rs.getBigDecimal("max_score"), rs.getBigDecimal("weight"));
    }
}