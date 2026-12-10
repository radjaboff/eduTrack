package com.edutrack.payment.debt;

import com.edutrack.center.domain.PaymentModel;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

/** To'lov turiga mos strategiyani tanlaydi (Spring topgan barcha strategiyalardan ro'yxat yig'adi). */
@Component
public class DebtStrategyFactory {

    /** To'lov turi -> strategiya */
    private final Map<PaymentModel, DebtCalculationStrategy> strategies = new EnumMap<>(PaymentModel.class);

    /** Spring bergan barcha strategiyalarni xaritaga joylaydi */
    public DebtStrategyFactory(List<DebtCalculationStrategy> all) {
        for (DebtCalculationStrategy strategy : all) {
            strategies.put(strategy.supports(), strategy);
        }
    }

    /** Berilgan to'lov turi uchun strategiyani qaytaradi */
    public DebtCalculationStrategy get(PaymentModel model) {
        DebtCalculationStrategy strategy = strategies.get(model);
        if (strategy == null) {
            throw new IllegalStateException("To'lov turi uchun strategiya topilmadi: " + model);
        }
        return strategy;
    }
}