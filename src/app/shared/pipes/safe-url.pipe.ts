import { Pipe, PipeTransform } from '@angular/core';
import { safeUrl } from '../../domain/url';

/**
 * `safeUrl` pipe (PLAN-FASES §5.3): replaces `urlSegura()` for `[href]` /
 * `[src]` bindings — only plain http(s) survives, everything else is ''.
 */
@Pipe({ name: 'safeUrl', standalone: true })
export class SafeUrlPipe implements PipeTransform {
  transform(url: string | null | undefined): string {
    return safeUrl(url);
  }
}
