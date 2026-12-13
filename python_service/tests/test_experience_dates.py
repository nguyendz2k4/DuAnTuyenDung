import unittest
from datetime import date

from experience_dates import summarize_experience


class WorkHistoryTests(unittest.TestCase):
    def test_merges_overlap_and_keeps_separate_periods(self):
        history = """Professional Experience
        Software engineer | 2017-02 through 2017-03
        Consultant | Feb 2023 – Jun 2024
        Developer | 01/2023 - 12/2023
        Developer | tháng 1 năm 2025 đến hiện tại
        Education
        Jan 2015 to Jan 2017"""
        self.assertEqual(summarize_experience(history, date(2025, 2, 1)), (22, False))

    def test_partial_and_unrecognized_timelines_require_verification(self):
        self.assertEqual(summarize_experience("No work section. 01/2020 - 01/2021"), (None, True))
        history = """Kinh nghiệm làm việc
        2020 - 2021: Kế toán
        01/2022 - 12/2022: Kiểm toán
        01/2030 - 12/2030: Kế toán"""
        self.assertEqual(summarize_experience(history, date(2025, 1, 1)), (12, True))

    def test_single_month_range_counts_once(self):
        self.assertEqual(summarize_experience("Work history: 04/2021 - 04/2021"), (1, False))
