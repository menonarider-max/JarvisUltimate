#!/usr/bin/env python3
"""
ADVANCED NLP PROCESSOR for Complex Business Commands
Handles mixed units, contextual requests, multi-step operations
"""

import re
import json
from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime, timedelta
import logging

@dataclass
class ParsedOrderItem:
    """Represents a parsed order item with smart unit detection"""
    product_name: str
    raw_product: str
    quantity: float
    unit_type: str  # case, pounds, count, each
    unit_display: str  # "3 cases", "20 lbs", "5 count"
    confidence: float
    ambiguity_flags: List[str]

@dataclass
class ParsedCommand:
    """Comprehensive command parsing result"""
    command_type: str
    confidence: float
    primary_entities: Dict[str, Any]
    secondary_entities: Dict[str, Any]
    context_hints: List[str]
    ambiguities: List[str]
    suggested_clarifications: List[str]
    immediate_actions: List[str]

class AdvancedNLPProcessor:
    """Handles complex, real-world business language parsing"""

    def __init__(self):
        self.setup_patterns()
        self.load_business_vocabulary()
        self.context_memory = {}

    def setup_patterns(self):
        """Setup regex patterns for complex business language"""

        # Quantity patterns (handles fractions, decimals, ranges)
        self.quantity_patterns = [
            r'(\d+(?:\.\d+)?)\s*(?:and\s*)?(\d+/\d+)?',  # "3.5" or "3 1/2"
            r'(\d+/\d+)',  # "1/2", "3/4"
            r'(\d+(?:\.\d+)?)',  # Simple numbers
        ]

        # Unit patterns (comprehensive)
        self.unit_patterns = {
            'case': [r'case[s]?', r'cs', r'box[es]?', r'ctn[s]?', r'carton[s]?'],
            'pounds': [r'pound[s]?', r'lbs?', r'lb[s]?', r'#', r'pound[s]?'],
            'count': [r'count', r'ct', r'each', r'pc[s]?', r'piece[s]?', r'individual[s]?'],
            'bags': [r'bag[s]?', r'sack[s]?', r'pk', r'pack[s]?']
        }

        # Product name patterns with variants
        self.product_patterns = {
            'cucumber': [r'cucumber[s]?', r'cucs?', r'cuke[s]?'],
            'carrots': [r'carrot[s]?'],
            'bell pepper red': [r'red\s+bell\s+pepper[s]?', r'red\s+pepper[s]?', r'bell\s+pepper[s]?\s+red'],
            'pineapple': [r'pineapple[s]?', r'pine[s]?'],
            'tomato': [r'tomato[es]?', r'tomatoes'],
            'onion': [r'onion[s]?'],
            'avocado': [r'avocado[s]?', r'avos?'],
        }

        # Business context patterns
        self.business_patterns = {
            'customer_info': [r'contact\s+info', r'phone\s+number', r'address', r'contact\s+details'],
            'order_modification': [r'addition[s]?', r'add\s+to', r'change[s]?', r'modify', r'update'],
            'route_planning': [r'route', r'delivery\s+order', r'which\s+first', r'prioritize', r'schedule'],
            'payment': [r'pay\s+supplier', r'send\s+payment', r'process\s+payment'],
            'bill_logging': [r'log\s+bill', r'record\s+invoice', r'new\s+bill', r'supplier\s+invoice']
        }

    def load_business_vocabulary(self):
        """Load business-specific terms and abbreviations"""

        self.business_terms = {
            # Customer abbreviations
            'el patron': 'El Patron Restaurant',
            'garcia': 'Garcia Market',
            'rodriguez': 'Rodriguez Grocery',

            # Product abbreviations
            'cucs': 'cucumber',
            'bells': 'bell pepper',
            'pines': 'pineapple',
            'toms': 'tomato',

            # Unit abbreviations
            '#': 'pounds',
            'ct': 'count',
            'cs': 'case',
        }

        # Supplier information
        self.suppliers = {
            'mountain view farms': {
                'id': 'sup_001',
                'contact': 'John Smith',
                'phone': '555-0101',
                'payment_method': 'ACH'
            },
            'valley fresh': {
                'id': 'sup_002',
                'contact': 'Maria Garcia',
                'phone': '555-0102',
                'payment_method': 'CHECK'
            }
        }

    def parse_complex_order(self, order_text: str) -> List[ParsedOrderItem]:
        """Parse complex orders with mixed units and informal language"""

        # Example: "el patron ordered, 3 cucumbers , 20# carrots, 1/2 red bell peppers, 5 pineapple count"

        print(f"[NLP] Parsing order: {order_text}")

        # Clean and normalize input
        normalized_text = self._normalize_text(order_text)
        print(f"[NLP] Normalized: {normalized_text}")

        # Split into item segments
        item_segments = self._split_order_items(normalized_text)
        print(f"[NLP] Segments: {item_segments}")

        parsed_items = []
        for segment in item_segments:
            item = self._parse_order_segment(segment)
            if item:
                parsed_items.append(item)

        return parsed_items

    def _normalize_text(self, text: str) -> str:
        """Normalize text for better parsing"""

        # Convert common abbreviations
        for abbrev, full in self.business_terms.items():
            text = re.sub(rf'\b{re.escape(abbrev)}\b', full, text, flags=re.IGNORECASE)

        # Normalize punctuation
        text = re.sub(r'[,;]+', ',', text)  # Standardize separators
        text = re.sub(r'\s+', ' ', text)    # Normalize whitespace

        return text.strip()

    def _split_order_items(self, text: str) -> List[str]:
        """Split order text into individual item segments"""

        # Remove order prefixes
        text = re.sub(r'.*?ordered[,:]?\s*', '', text, flags=re.IGNORECASE)

        # Split on commas, but be smart about it
        segments = []
        current_segment = ""

        parts = text.split(',')
        for part in parts:
            part = part.strip()
            if not part:
                continue

            # Check if this looks like a new item (has quantity + product pattern)
            if self._looks_like_new_item(part):
                if current_segment:
                    segments.append(current_segment.strip())
                current_segment = part
            else:
                # Continuation of previous item
                current_segment += " " + part

        # Don't forget the last segment
        if current_segment:
            segments.append(current_segment.strip())

        return segments

    def _looks_like_new_item(self, segment: str) -> bool:
        """Check if a segment looks like the start of a new item"""

        # Look for quantity patterns at the start
        quantity_pattern = r'^\s*(\d+(?:\.\d+)?|\d+/\d+)'
        return bool(re.search(quantity_pattern, segment))

    def _parse_order_segment(self, segment: str) -> Optional[ParsedOrderItem]:
        """Parse individual order segment into structured item"""

        print(f"[NLP] Parsing segment: '{segment}'")

        # Extract quantity
        quantity_match = self._extract_quantity(segment)
        if not quantity_match:
            print(f"[NLP] No quantity found in: {segment}")
            return None

        quantity, remaining_text = quantity_match
        print(f"[NLP] Quantity: {quantity}, Remaining: '{remaining_text}'")

        # Extract unit
        unit_match = self._extract_unit(remaining_text)
        if unit_match:
            unit_type, unit_display, remaining_text = unit_match
        else:
            # Default unit logic based on context
            unit_type, unit_display = self._infer_default_unit(remaining_text)

        print(f"[NLP] Unit: {unit_type} ({unit_display}), Remaining: '{remaining_text}'")

        # Extract product
        product_name = self._extract_product(remaining_text)
        print(f"[NLP] Product: {product_name}")

        if not product_name:
            return None

        return ParsedOrderItem(
            product_name=product_name,
            raw_product=remaining_text,
            quantity=quantity,
            unit_type=unit_type,
            unit_display=f"{quantity} {unit_display}",
            confidence=self._calculate_confidence(segment, quantity, unit_type, product_name),
            ambiguity_flags=self._identify_ambiguities(segment, product_name, unit_type)
        )

    def _extract_quantity(self, text: str) -> Optional[Tuple[float, str]]:
        """Extract quantity from text and return remaining text"""

        # Handle fractions like "1/2"
        fraction_match = re.search(r'(\d+)/(\d+)', text)
        if fraction_match:
            numerator = float(fraction_match.group(1))
            denominator = float(fraction_match.group(2))
            quantity = numerator / denominator
            remaining = text[fraction_match.end():].strip()
            return quantity, remaining

        # Handle mixed numbers like "3 1/2"
        mixed_match = re.search(r'(\d+)\s+(\d+)/(\d+)', text)
        if mixed_match:
            whole = float(mixed_match.group(1))
            numerator = float(mixed_match.group(2))
            denominator = float(mixed_match.group(3))
            quantity = whole + (numerator / denominator)
            remaining = text[mixed_match.end():].strip()
            return quantity, remaining

        # Handle decimals and whole numbers
        decimal_match = re.search(r'(\d+(?:\.\d+)?)', text)
        if decimal_match:
            quantity = float(decimal_match.group(1))
            remaining = text[decimal_match.end():].strip()
            return quantity, remaining

        return None

    def _extract_unit(self, text: str) -> Optional[Tuple[str, str, str]]:
        """Extract unit type and return remaining text"""

        for unit_type, patterns in self.unit_patterns.items():
            for pattern in patterns:
                match = re.search(rf'\b{pattern}\b', text, re.IGNORECASE)
                if match:
                    unit_display = self._get_unit_display_name(unit_type)
                    remaining = text[:match.start()] + text[match.end():]
                    remaining = remaining.strip()
                    return unit_type, unit_display, remaining

        return None

    def _get_unit_display_name(self, unit_type: str) -> str:
        """Get display name for unit type"""
        display_names = {
            'case': 'case',
            'pounds': 'lbs',
            'count': 'count',
            'bags': 'bags'
        }
        return display_names.get(unit_type, unit_type)

    def _infer_default_unit(self, product_text: str) -> Tuple[str, str]:
        """Infer default unit based on product context"""

        # Product-specific defaults
        product_defaults = {
            'cucumber': ('case', 'case'),
            'carrots': ('pounds', 'lbs'),
            'bell pepper': ('case', 'case'),
            'pineapple': ('count', 'count'),
            'tomato': ('case', 'case'),
        }

        for product, (unit_type, display) in product_defaults.items():
            if product in product_text.lower():
                return unit_type, display

        # Global default
        return 'case', 'case'

    def _extract_product(self, text: str) -> Optional[str]:
        """Extract product name from remaining text"""

        text = text.lower().strip()

        # Try exact pattern matches first
        for product_name, patterns in self.product_patterns.items():
            for pattern in patterns:
                if re.search(rf'\b{pattern}\b', text, re.IGNORECASE):
                    return product_name

        # Fuzzy matching for partial names
        words = text.split()
        for word in words:
            if len(word) > 3:  # Skip short words
                for product_name in self.product_patterns.keys():
                    if word in product_name or product_name.split()[0].startswith(word):
                        return product_name

        # Return the cleaned text if no pattern match
        cleaned = re.sub(r'[^\w\s]', '', text).strip()
        return cleaned if cleaned else None

    def _calculate_confidence(self, original_segment: str, quantity: float, unit_type: str, product_name: str) -> float:
        """Calculate parsing confidence score"""

        confidence = 1.0

        # Reduce confidence for ambiguous patterns
        if not product_name or len(product_name) < 3:
            confidence -= 0.3

        if quantity <= 0:
            confidence -= 0.4

        # Increase confidence for clear patterns
        if unit_type in ['case', 'pounds', 'count']:
            confidence += 0.1

        if any(pattern in original_segment.lower() for patterns in self.product_patterns.values() for pattern in patterns):
            confidence += 0.2

        return min(1.0, max(0.1, confidence))

    def _identify_ambiguities(self, segment: str, product_name: str, unit_type: str) -> List[str]:
        """Identify potential ambiguities in parsing"""

        ambiguities = []

        if not product_name or len(product_name) < 3:
            ambiguities.append("unclear_product")

        if unit_type == 'case' and 'count' in segment.lower():
            ambiguities.append("unit_ambiguity")

        if '/' in segment and unit_type != 'pounds':
            ambiguities.append("fraction_unit_mismatch")

        return ambiguities

    def parse_business_command(self, command_text: str) -> ParsedCommand:
        """Parse complex business commands with context awareness"""

        print(f"[NLP] Parsing business command: {command_text}")

        # Normalize command
        normalized = command_text.lower().strip()

        # Determine command type
        command_type = self._classify_command(normalized)

        # Extract entities based on command type
        entities = self._extract_command_entities(normalized, command_type)

        # Generate contextual insights
        context_hints = self._generate_context_hints(command_type, entities)

        # Identify ambiguities
        ambiguities = self._identify_command_ambiguities(normalized, entities)

        # Suggest clarifications if needed
        clarifications = self._suggest_clarifications(ambiguities, entities)

        return ParsedCommand(
            command_type=command_type,
            confidence=self._calculate_command_confidence(normalized, entities),
            primary_entities=entities.get('primary', {}),
            secondary_entities=entities.get('secondary', {}),
            context_hints=context_hints,
            ambiguities=ambiguities,
            suggested_clarifications=clarifications,
            immediate_actions=self._determine_immediate_actions(command_type, entities)
        )

    def _classify_command(self, text: str) -> str:
        """Classify the type of business command"""

        classification_patterns = {
            'order_processing': [r'ordered', r'wants', r'needs', r'invoice'],
            'contact_lookup': [r'contact\s+info', r'phone', r'address', r'call'],
            'order_modification': [r'addition', r'change', r'modify', r'add\s+to'],
            'route_planning': [r'route', r'first', r'prioritize', r'delivery\s+order'],
            'payment_processing': [r'pay\s+supplier', r'send\s+payment'],
            'bill_logging': [r'log\s+bill', r'record', r'supplier.*invoice']
        }

        for cmd_type, patterns in classification_patterns.items():
            for pattern in patterns:
                if re.search(pattern, text):
                    return cmd_type

        return 'general'

    def _extract_command_entities(self, text: str, command_type: str) -> Dict[str, Dict]:
        """Extract relevant entities based on command type"""

        entities = {'primary': {}, 'secondary': {}}

        # Customer extraction
        customers = self._extract_customers(text)
        if customers:
            entities['primary']['customers'] = customers

        # Supplier extraction
        suppliers = self._extract_suppliers(text)
        if suppliers:
            entities['primary']['suppliers'] = suppliers

        # Product extraction (if order-related)
        if 'order' in command_type:
            products = self.parse_complex_order(text)
            if products:
                entities['primary']['products'] = [
                    {
                        'name': p.product_name,
                        'quantity': p.quantity,
                        'unit': p.unit_type,
                        'display': p.unit_display
                    } for p in products
                ]

        # Route/location extraction
        if 'route' in command_type:
            locations = self._extract_locations(text)
            entities['secondary']['locations'] = locations

        return entities

    def _extract_customers(self, text: str) -> List[str]:
        """Extract customer names from text"""
        customers = []

        customer_patterns = [
            r'el\s+patron',
            r'garcia\s+market',
            r'rodriguez\s+grocery'
        ]

        for pattern in customer_patterns:
            if re.search(pattern, text, re.IGNORECASE):
                customers.append(pattern.replace('\\s+', ' '))

        return customers

    def _extract_suppliers(self, text: str) -> List[str]:
        """Extract supplier names from text"""
        suppliers = []

        for supplier_name in self.suppliers.keys():
            if supplier_name in text:
                suppliers.append(supplier_name)

        # Also look for generic "supplier x" pattern
        supplier_match = re.search(r'supplier\s+([a-zA-Z]+)', text, re.IGNORECASE)
        if supplier_match:
            suppliers.append(f"supplier_{supplier_match.group(1)}")

        return suppliers

    def _extract_locations(self, text: str) -> List[str]:
        """Extract location references from text"""
        locations = []

        location_patterns = [
            r'route', r'delivery', r'stop', r'address'
        ]

        for pattern in location_patterns:
            if re.search(pattern, text):
                locations.append(pattern)

        return locations

    def _generate_context_hints(self, command_type: str, entities: Dict) -> List[str]:
        """Generate contextual hints for better processing"""
        hints = []

        if command_type == 'contact_lookup' and entities.get('primary', {}).get('customers'):
            customer = entities['primary']['customers'][0]
            hints.append(f"Looking up contact information for {customer}")

        if command_type == 'route_planning':
            hints.append("Optimizing delivery route based on location and priority")

        if command_type == 'payment_processing':
            hints.append("Processing supplier payment - check account balance and payment method")

        return hints

    def _identify_command_ambiguities(self, text: str, entities: Dict) -> List[str]:
        """Identify ambiguities in business commands"""
        ambiguities = []

        # Check for unclear references
        if 'supplier x' in text:
            ambiguities.append("unclear_supplier_reference")

        if re.search(r'\bthis\b|\bthat\b|\bthe\b', text) and not entities.get('primary'):
            ambiguities.append("unclear_entity_reference")

        return ambiguities

    def _suggest_clarifications(self, ambiguities: List[str], entities: Dict) -> List[str]:
        """Suggest clarifications for ambiguous commands"""
        clarifications = []

        if "unclear_supplier_reference" in ambiguities:
            clarifications.append("Which supplier? (Mountain View Farms, Valley Fresh, etc.)")

        if "unclear_entity_reference" in ambiguities:
            clarifications.append("Could you be more specific about which customer or product?")

        return clarifications

    def _calculate_command_confidence(self, text: str, entities: Dict) -> float:
        """Calculate confidence in command parsing"""
        confidence = 0.7  # Base confidence

        if entities.get('primary'):
            confidence += 0.2

        if len(text.split()) > 3:
            confidence += 0.1

        return min(1.0, confidence)

    def _determine_immediate_actions(self, command_type: str, entities: Dict) -> List[str]:
        """Determine immediate actions needed"""
        actions = []

        if command_type == 'contact_lookup':
            actions.append("lookup_customer_contact")

        if command_type == 'order_processing':
            actions.append("create_invoice")
            actions.append("check_inventory_availability")

        if command_type == 'payment_processing':
            actions.append("process_supplier_payment")

        return actions

# Test the advanced NLP system
def test_advanced_nlp():
    """Test the advanced NLP processor with real-world examples"""

    nlp = AdvancedNLPProcessor()

    # Test complex orders
    test_orders = [
        "el patron ordered, 3 cucumbers, 20# carrots, 1/2 red bell peppers, 5 pineapple count",
        "garcia wants 2.5 cases tomatoes, 10 lbs onions, and 6 each avocado",
        "Rodriguez needs the usual plus 15 pounds carrots extra"
    ]

    print("🧠 ADVANCED NLP PROCESSOR TESTING")
    print("=" * 50)

    for i, order in enumerate(test_orders, 1):
        print(f"\n{i}. Testing Order: \"{order}\"")
        print("-" * 40)

        parsed_items = nlp.parse_complex_order(order)

        for item in parsed_items:
            print(f"   📦 Product: {item.product_name}")
            print(f"   📊 Quantity: {item.unit_display}")
            print(f"   🎯 Confidence: {item.confidence:.2f}")
            if item.ambiguity_flags:
                print(f"   ⚠️  Ambiguities: {', '.join(item.ambiguity_flags)}")
            print()

    # Test business commands
    test_commands = [
        "i need the contact info for el patron",
        "el patron has made additions to their order",
        "prioritize el patron on this route",
        "i have these 3 restaurants, which stop should i make first",
        "i need to pay supplier mountain view farms for the last invoice",
        "valley fresh just sent me this bill, please log it"
    ]

    print("\n🎤 BUSINESS COMMAND TESTING")
    print("=" * 50)

    for i, command in enumerate(test_commands, 1):
        print(f"\n{i}. Testing Command: \"{command}\"")
        print("-" * 40)

        parsed_command = nlp.parse_business_command(command)

        print(f"   🎯 Type: {parsed_command.command_type}")
        print(f"   📊 Confidence: {parsed_command.confidence:.2f}")
        print(f"   🔧 Actions: {', '.join(parsed_command.immediate_actions)}")

        if parsed_command.context_hints:
            print(f"   💡 Context: {', '.join(parsed_command.context_hints)}")

        if parsed_command.suggested_clarifications:
            print(f"   ❓ Clarifications: {', '.join(parsed_command.suggested_clarifications)}")

        print()

if __name__ == "__main__":
    test_advanced_nlp()