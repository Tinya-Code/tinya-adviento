import { Pipe, PipeTransform } from '@angular/core';
import { benefitLabel } from '../../domain/benefit';
import type { Discount } from '../../domain/campaign.types';

/**
 * `benefitLabel` pipe (PLAN-FASES §5.3): pure formatting wrapper around the
 * domain function so the rendered label can never contradict the calculation.
 */
@Pipe({ name: 'benefitLabel', standalone: true })
export class BenefitLabelPipe implements PipeTransform {
  transform(discount: Discount | null | undefined): string {
    return benefitLabel(discount);
  }
}
