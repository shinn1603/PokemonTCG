package com.pokevault.modules.loyalty;

import com.pokevault.common.BusinessException;
import com.pokevault.common.ResourceNotFoundException;
import com.pokevault.modules.auth.User;
import com.pokevault.modules.auth.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class LoyaltyService {

    private static final long[] WEEKLY_REWARDS = {100L, 100L, 200L, 200L, 300L, 300L, 1000L};

    private final UserRepository userRepository;
    private final PointTransactionRepository txRepository;
    private final DailyCheckinRepository checkinRepository;

    public LoyaltyService(UserRepository userRepository,
                          PointTransactionRepository txRepository,
                          DailyCheckinRepository checkinRepository) {
        this.userRepository = userRepository;
        this.txRepository = txRepository;
        this.checkinRepository = checkinRepository;
    }

    public record PointTxResponse(
            Long id,
            String txType,
            Long amount,
            Long balanceAfter,
            String referenceType,
            String referenceId,
            String note,
            LocalDateTime createdAt
    ) {
        public static PointTxResponse from(PointTransaction t) {
            return new PointTxResponse(t.getId(), t.getTxType(), t.getAmount(), t.getBalanceAfter(),
                    t.getReferenceType(), t.getReferenceId(), t.getNote(), t.getCreatedAt());
        }
    }

    public record CheckinDayItem(int day, long reward, boolean completed) {}

    public record LoyaltyDashboardResponse(
            Long balance,
            Long totalEarned,
            Long totalSpent,
            Long totalCheckins,
            Integer currentStreak,
            boolean checkedInToday,
            List<CheckinDayItem> weeklySchedule,
            List<PointTxResponse> recentTransactions
    ) {}

    @Transactional(readOnly = true)
    public LoyaltyDashboardResponse getDashboard(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        LocalDate today = LocalDate.now();
        boolean checkedToday = checkinRepository.existsByUserIdAndCheckinDate(userId, today);
        int streak = computeCurrentStreak(userId, today);

        List<CheckinDayItem> schedule = new java.util.ArrayList<>();
        for (int i = 0; i < WEEKLY_REWARDS.length; i++) {
            int dayNum = i + 1;
            schedule.add(new CheckinDayItem(dayNum, WEEKLY_REWARDS[i], dayNum <= streak));
        }

        List<PointTxResponse> txs = txRepository.findTop50ByUserIdOrderByCreatedAtDesc(userId)
                .stream().map(PointTxResponse::from).toList();

        return new LoyaltyDashboardResponse(
                user.getPointBalance(),
                txRepository.sumEarnedByUserId(userId),
                txRepository.sumSpentByUserId(userId),
                checkinRepository.countByUserId(userId),
                streak,
                checkedToday,
                schedule,
                txs
        );
    }

    @Transactional
    public LoyaltyDashboardResponse dailyCheckin(Long userId) {
        LocalDate today = LocalDate.now();
        if (checkinRepository.existsByUserIdAndCheckinDate(userId, today)) {
            throw new BusinessException("Bạn đã điểm danh nhận PokéPoint hôm nay rồi");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));

        int prevStreak = checkinRepository.findTopByUserIdOrderByCheckinDateDesc(userId)
                .filter(c -> c.getCheckinDate().equals(today.minusDays(1)))
                .map(DailyCheckin::getStreakDay)
                .orElse(0);
        int newStreak = (prevStreak % 7) + 1;
        long reward = WEEKLY_REWARDS[newStreak - 1];

        DailyCheckin checkin = new DailyCheckin();
        checkin.setUser(user);
        checkin.setCheckinDate(today);
        checkin.setStreakDay(newStreak);
        checkin.setPointsEarned(reward);
        checkinRepository.save(checkin);

        creditPoints(userId, reward, "EARN_CHECKIN", "CHECKIN", today.toString(),
                "Điểm danh ngày thứ " + newStreak + " trong tuần");

        return getDashboard(userId);
    }

    @Transactional
    public long creditPoints(Long userId, long amount, String txType, String refType, String refId, String note) {
        if (amount <= 0) return getBalance(userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        long newBalance = user.getPointBalance() + amount;
        user.setPointBalance(newBalance);
        userRepository.save(user);

        PointTransaction tx = new PointTransaction();
        tx.setUser(user);
        tx.setTxType(txType);
        tx.setAmount(amount);
        tx.setBalanceAfter(newBalance);
        tx.setReferenceType(refType);
        tx.setReferenceId(refId);
        tx.setNote(note);
        txRepository.save(tx);
        return newBalance;
    }

    @Transactional
    public long spendPoints(Long userId, long amount, String refType, String refId, String note) {
        return deductPoints(userId, amount, "SPEND_ORDER", refType, refId, note);
    }

    @Transactional
    public long adjustPoints(Long userId, long delta, String actor, String note) {
        if (delta > 0) {
            return creditPoints(userId, delta, "ADMIN_ADJUST", "ADMIN", actor, note);
        }
        return deductPoints(userId, Math.abs(delta), "ADMIN_ADJUST", "ADMIN", actor, note);
    }

    private long deductPoints(Long userId, long amount, String txType, String refType, String refId, String note) {
        if (amount <= 0) return getBalance(userId);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng"));
        if (user.getPointBalance() < amount) {
            throw new BusinessException("Số dư PokéPoint không đủ (hiện có: " + user.getPointBalance() + ")");
        }
        long newBalance = user.getPointBalance() - amount;
        user.setPointBalance(newBalance);
        userRepository.save(user);

        PointTransaction tx = new PointTransaction();
        tx.setUser(user);
        tx.setTxType(txType);
        tx.setAmount(-amount);
        tx.setBalanceAfter(newBalance);
        tx.setReferenceType(refType);
        tx.setReferenceId(refId);
        tx.setNote(note);
        txRepository.save(tx);
        return newBalance;
    }

    public long getBalance(Long userId) {
        return userRepository.findById(userId).map(User::getPointBalance).orElse(0L);
    }

    private int computeCurrentStreak(Long userId, LocalDate today) {
        return checkinRepository.findTopByUserIdOrderByCheckinDateDesc(userId)
                .filter(c -> c.getCheckinDate().equals(today) || c.getCheckinDate().equals(today.minusDays(1)))
                .map(DailyCheckin::getStreakDay)
                .orElse(0);
    }
}
