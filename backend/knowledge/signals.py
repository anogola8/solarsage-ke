"""Signal handlers that make RuleAudit automatic.

Every time a Rule is created or updated, we capture the previous and new
state into RuleAudit. This is the version control promised in the spec.
"""
from django.db.models.signals import pre_save, post_save
from django.dispatch import receiver
from .models import Rule, RuleAudit


@receiver(pre_save, sender=Rule)
def capture_previous_rule_state(sender, instance, **kwargs):
    if not instance.pk:
        instance._previous_state = None
        instance._previous_version = 0
        return
    try:
        previous = Rule.objects.get(pk=instance.pk)
    except Rule.DoesNotExist:
        instance._previous_state = None
        instance._previous_version = 0
        return
    instance._previous_state = previous.snapshot()
    instance._previous_version = previous.version


@receiver(post_save, sender=Rule)
def write_rule_audit(sender, instance, created, **kwargs):
    previous_state = getattr(instance, "_previous_state", None)
    previous_version = getattr(instance, "_previous_version", 0)

    if created:
        RuleAudit.objects.create(
            rule=instance,
            changed_by=None,
            reason="Initial creation",
            previous_state={},
            new_state=instance.snapshot(),
            previous_version=0,
            new_version=instance.version,
        )
        return

    if previous_state is None:
        return

    new_state = instance.snapshot()
    if previous_state == new_state:
        return

    # Bump version on the rule when the substantive fields change
    Rule.objects.filter(pk=instance.pk).update(version=previous_version + 1)
    instance.version = previous_version + 1

    RuleAudit.objects.create(
        rule=instance,
        changed_by=None,
        reason="Automatically captured change",
        previous_state=previous_state,
        new_state=new_state,
        previous_version=previous_version,
        new_version=previous_version + 1,
    )
