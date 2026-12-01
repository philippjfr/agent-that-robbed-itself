"""
The demo pages, in talk order. Add a page by writing a ``Section`` subclass
in its own module (see ``apps/pages/base.py``) and listing it here.
"""

from apps.pages.contain import Contain
from apps.pages.design import Design
from apps.pages.detect import Detect
from apps.pages.problem import Problem

SECTIONS = [Problem, Detect, Contain, Design]
